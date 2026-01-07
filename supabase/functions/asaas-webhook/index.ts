import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

// Asaas Webhook Token for validation (optional but recommended)
const WEBHOOK_TOKEN = Deno.env.get('ASAAS_WEBHOOK_TOKEN')

interface AsaasWebhookEvent {
  event: string
  payment?: {
    id: string
    customer: string
    value: number
    netValue?: number
    originalValue?: number
    status: string
    billingType: string
    dueDate: string
    invoiceUrl?: string
    description?: string
  }
  customer?: {
    id: string
    name: string
    email?: string
  }
}

// Map Asaas payment status to our internal status
function mapPaymentStatus(asaasStatus: string): string {
  const statusMap: Record<string, string> = {
    PENDING: 'pending',
    RECEIVED: 'paid',
    OVERDUE: 'overdue',
    REFUNDED: 'refunded',
    RECEIVED_IN_CASH_UNDONE: 'pending',
    CHARGEBACK_REQUESTED: 'pending',
    CHARGEBACK_DISPUTE: 'pending',
    AWAITING_CHARGEBACK_REVERSAL: 'pending',
    DUNNING_REQUESTED: 'pending',
    DUNNING_RECEIVED: 'paid',
    AWAITING_RISK_ANALYSIS: 'pending',
    APPROVED: 'paid',
    REFUSED: 'canceled',
    REFUND_REQUESTED: 'pending',
    REFUNDED: 'refunded',
    CHARGEBACK: 'canceled',
    CHARGEBACK_DISPUTE: 'pending',
    AWAITING_CHARGEBACK_REVERSAL: 'pending',
  }

  return statusMap[asaasStatus] || 'pending'
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Validate webhook token if configured
    if (WEBHOOK_TOKEN) {
      const token = req.headers.get('x-asaas-token') || req.headers.get('authorization')
      if (token !== WEBHOOK_TOKEN && !token?.includes(WEBHOOK_TOKEN)) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          },
        )
      }
    }

    const event: AsaasWebhookEvent = await req.json()

    console.log('Webhook recebido:', JSON.stringify(event, null, 2))
    console.log('Tipo de evento:', event.event)

    if (!event.event) {
      throw new Error('Event type is required')
    }

    // Create Supabase admin client (bypasses RLS for webhook updates)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    // Handle payment deletion events FIRST (before other payment events)
    // Check multiple possible event names that Asaas might use
    const deletionEvents = [
      'PAYMENT_DELETED',
      'PAYMENT_REMOVED',
      'PAYMENT_DELETE',
      'PAYMENT_REMOVE',
      'payment.deleted',
      'payment.removed',
    ]

    if (event.payment && deletionEvents.includes(event.event)) {
      const payment = event.payment
      console.log(`Processando evento de exclusão: ${event.event} para pagamento Asaas: ${payment.id}`)

      // Find payment by asaas_payment_id
      const { data: existingPayment, error: findError } = await supabase
        .from('payments')
        .select('id, client_id, asaas_payment_id')
        .eq('asaas_payment_id', payment.id)
        .maybeSingle()

      if (findError && findError.code !== 'PGRST116') {
        console.error('Erro ao buscar pagamento para exclusão:', findError)
        throw new Error('Erro ao buscar pagamento no banco de dados')
      }

      if (existingPayment) {
        console.log(`Encontrado pagamento local ${existingPayment.id} para exclusão`)
        const { error: deleteError } = await supabase
          .from('payments')
          .delete()
          .eq('id', existingPayment.id)

        if (deleteError) {
          console.error('Erro ao deletar pagamento:', deleteError)
          throw new Error('Erro ao deletar pagamento no banco de dados')
        }

        console.log(`✅ Pagamento ${existingPayment.id} deletado via webhook`)
        return new Response(
          JSON.stringify({ message: 'Pagamento deletado com sucesso' }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          },
        )
      } else {
        console.warn(
          `⚠️ Pagamento do Asaas ${payment.id} não encontrado no banco de dados para exclusão`,
        )
        // Return success anyway - payment might have been deleted already
        return new Response(
          JSON.stringify({ message: 'Pagamento não encontrado localmente (já foi deletado ou nunca existiu)' }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          },
        )
      }
    }

    // Handle other payment events
    if (event.payment) {
      const payment = event.payment
      console.log(`Processando evento de pagamento: ${event.event} para pagamento Asaas: ${payment.id}`)

      // Find payment by asaas_payment_id
      const { data: existingPayment, error: findError } = await supabase
        .from('payments')
        .select('id, client_id')
        .eq('asaas_payment_id', payment.id)
        .maybeSingle()

      if (findError && findError.code !== 'PGRST116') {
        // PGRST116 = not found, which is OK for new payments
        console.error('Erro ao buscar pagamento:', findError)
        throw new Error('Erro ao buscar pagamento no banco de dados')
      }

      const mappedStatus = mapPaymentStatus(payment.status)

      if (existingPayment) {
        // Update existing payment
        const { error: updateError } = await supabase
          .from('payments')
          .update({
            status: mappedStatus,
            asaas_invoice_url: payment.invoiceUrl || existingPayment.asaas_invoice_url,
          })
          .eq('id', existingPayment.id)

        if (updateError) {
          console.error('Erro ao atualizar pagamento:', updateError)
          throw new Error('Erro ao atualizar pagamento no banco de dados')
        }

        console.log(
          `Pagamento ${existingPayment.id} atualizado para status: ${mappedStatus}`,
        )
      } else {
        // Payment not found - might be created outside our system
        // We could create it, but for now we'll just log
        console.warn(
          `Pagamento do Asaas ${payment.id} não encontrado no banco de dados`,
        )
      }
    }

    // Handle customer events (if needed in the future)
    if (event.customer) {
      const customer = event.customer

      // Find client by asaas_customer_id
      const { data: existingClient, error: findError } = await supabase
        .from('clients')
        .select('id')
        .eq('asaas_customer_id', customer.id)
        .single()

      if (findError && findError.code !== 'PGRST116') {
        console.error('Erro ao buscar cliente:', findError)
        // Don't throw - customer events are less critical
      } else if (existingClient) {
        // Update client if needed (e.g., email changes)
        // For now, we'll just log
        console.log(`Cliente ${existingClient.id} atualizado via webhook`)
      }
    }

    return new Response(
      JSON.stringify({ message: 'Webhook processado com sucesso' }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  } catch (error) {
    console.error('Erro ao processar webhook:', error)
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Erro desconhecido',
      }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }
})

