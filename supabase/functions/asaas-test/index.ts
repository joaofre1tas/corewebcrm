import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

// Asaas API Configuration
const ASAAS_API_KEY = Deno.env.get('ASAASAPI')
const ASAAS_API_URL = Deno.env.get('ASAASAPIURL') || 'https://sandbox.asaas.com/api/v3'

interface AsaasCustomer {
  id?: string
  name: string
  email?: string
  cpfCnpj?: string
  phone?: string
  externalReference?: string
}

interface AsaasPayment {
  id?: string
  customer: string
  billingType: string
  value: number
  dueDate: string
  description?: string
  externalReference?: string
  fine?: number
  interest?: number
}

interface AsaasSubscription {
  id?: string
  customer: string
  billingType: string
  value: number
  cycle: string
  nextDueDate: string
  endDate?: string
  description?: string
  externalReference?: string
}

async function createAsaasCustomer(
  client: AsaasCustomer,
): Promise<{ id: string }> {
  if (!ASAAS_API_KEY) {
    throw new Error('ASAASAPI não configurada')
  }

  const response = await fetch(`${ASAAS_API_URL}/customers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      access_token: ASAAS_API_KEY,
    },
    body: JSON.stringify({
      name: client.name,
      email: client.email || undefined,
      cpfCnpj: client.cpfCnpj || undefined,
      phone: client.phone || undefined,
      externalReference: client.externalReference || undefined,
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(
      `Erro ao criar cliente no Asaas: ${errorData.message || response.statusText}`,
    )
  }

  return await response.json()
}

async function createAsaasPayment(
  payment: AsaasPayment,
): Promise<{ id: string; invoiceUrl: string }> {
  if (!ASAAS_API_KEY) {
    throw new Error('ASAASAPI não configurada')
  }

  const paymentBody: any = {
    customer: payment.customer,
    billingType: payment.billingType,
    value: payment.value,
    dueDate: payment.dueDate,
  }

  if (payment.description) {
    paymentBody.description = payment.description
  }

  if (payment.externalReference) {
    paymentBody.externalReference = payment.externalReference
  }

  // Asaas expects fine and interest as numbers (percentages)
  console.log('Valores de fine e interest recebidos:', {
    fine: payment.fine,
    interest: payment.interest,
    fineType: typeof payment.fine,
    interestType: typeof payment.interest,
  })
  
  if (payment.fine !== undefined && payment.fine !== null && payment.fine > 0) {
    paymentBody.fine = Number(payment.fine)
    console.log('Multa aplicada:', paymentBody.fine)
  } else {
    console.log('Multa não aplicada - valor:', payment.fine)
  }

  if (payment.interest !== undefined && payment.interest !== null && payment.interest > 0) {
    paymentBody.interest = Number(payment.interest)
    console.log('Juros aplicados:', paymentBody.interest)
  } else {
    console.log('Juros não aplicados - valor:', payment.interest)
  }

  console.log('Criando pagamento no Asaas:', JSON.stringify(paymentBody, null, 2))

  const response = await fetch(`${ASAAS_API_URL}/payments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      access_token: ASAAS_API_KEY,
    },
    body: JSON.stringify(paymentBody),
  })

  if (!response.ok) {
    const errorText = await response.text()
    let errorData: any = {}
    try {
      errorData = JSON.parse(errorText)
    } catch {
      errorData = { message: errorText }
    }
    console.error('Erro na resposta do Asaas:', {
      status: response.status,
      statusText: response.statusText,
      error: errorData,
    })
    throw new Error(
      `Erro ao criar pagamento no Asaas: ${errorData.message || errorData.errors?.[0]?.description || response.statusText}`,
    )
  }

  const data = await response.json()
  return {
    id: data.id,
    invoiceUrl: data.invoiceUrl || `https://www.asaas.com/c/${data.id}`,
  }
}

async function createAsaasSubscription(
  subscription: AsaasSubscription,
): Promise<{ id: string }> {
  if (!ASAAS_API_KEY) {
    throw new Error('ASAASAPI não configurada')
  }

  const subscriptionBody: any = {
    customer: subscription.customer,
    billingType: subscription.billingType,
    value: subscription.value,
    cycle: subscription.cycle,
    nextDueDate: subscription.nextDueDate,
  }

  if (subscription.endDate) {
    subscriptionBody.endDate = subscription.endDate
  }

  if (subscription.description) {
    subscriptionBody.description = subscription.description
  }

  if (subscription.externalReference) {
    subscriptionBody.externalReference = subscription.externalReference
  }

  console.log('Criando assinatura no Asaas:', JSON.stringify(subscriptionBody, null, 2))

  const response = await fetch(`${ASAAS_API_URL}/subscriptions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      access_token: ASAAS_API_KEY,
    },
    body: JSON.stringify(subscriptionBody),
  })

  if (!response.ok) {
    const errorText = await response.text()
    let errorData: any = {}
    try {
      errorData = JSON.parse(errorText)
    } catch {
      errorData = { message: errorText }
    }
    console.error('Erro na resposta do Asaas:', {
      status: response.status,
      statusText: response.statusText,
      error: errorData,
    })
    throw new Error(
      `Erro ao criar assinatura no Asaas: ${errorData.message || errorData.errors?.[0]?.description || response.statusText}`,
    )
  }

  const data = await response.json()
  return {
    id: data.id,
  }
}

async function deleteAsaasSubscription(subscriptionId: string): Promise<void> {
  if (!ASAAS_API_KEY) {
    throw new Error('ASAASAPI não configurada')
  }

  console.log('Deletando assinatura no Asaas:', subscriptionId)

  const response = await fetch(`${ASAAS_API_URL}/subscriptions/${subscriptionId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      access_token: ASAAS_API_KEY,
    },
  })

  // If subscription doesn't exist in Asaas (404), that's OK - it's already deleted
  if (response.status === 404) {
    console.log('Assinatura não encontrada no Asaas (já foi deletada):', subscriptionId)
    return
  }

  if (!response.ok) {
    const errorText = await response.text()
    let errorData: any = {}
    try {
      errorData = JSON.parse(errorText)
    } catch {
      errorData = { message: errorText }
    }
    console.error('Erro ao deletar assinatura no Asaas:', {
      status: response.status,
      statusText: response.statusText,
      error: errorData,
    })
    throw new Error(
      `Erro ao deletar assinatura no Asaas: ${errorData.message || errorData.errors?.[0]?.description || response.statusText}`,
    )
  }

  console.log('Assinatura deletada no Asaas com sucesso:', subscriptionId)
}

async function deleteAsaasPayment(paymentId: string): Promise<void> {
  if (!ASAAS_API_KEY) {
    throw new Error('ASAASAPI não configurada')
  }

  console.log('Deletando pagamento no Asaas:', paymentId)

  const response = await fetch(`${ASAAS_API_URL}/payments/${paymentId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      access_token: ASAAS_API_KEY,
    },
  })

  // If payment doesn't exist in Asaas (404), that's OK - it's already deleted
  if (response.status === 404) {
    console.log('Pagamento não encontrado no Asaas (já foi deletado):', paymentId)
    return
  }

  if (!response.ok) {
    const errorText = await response.text()
    let errorData: any = {}
    try {
      errorData = JSON.parse(errorText)
    } catch {
      errorData = { message: errorText }
    }
    console.error('Erro ao deletar pagamento no Asaas:', {
      status: response.status,
      statusText: response.statusText,
      error: errorData,
    })
    throw new Error(
      `Erro ao deletar pagamento no Asaas: ${errorData.message || errorData.errors?.[0]?.description || response.statusText}`,
    )
  }

  console.log('Pagamento deletado no Asaas com sucesso:', paymentId)
}

Deno.serve(async (req: Request) => {
  console.log('Edge Function asaas-test chamada:', req.method, req.url)
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      console.error('Missing Authorization header')
      throw new Error('Missing Authorization header')
    }

    console.log('Authorization header presente:', authHeader ? 'Sim' : 'Não')

    // Create a Supabase client with the user's auth context (RLS)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    )

    // Get current user from JWT token
    const {
      data: { user: currentUser },
      error: userError,
    } = await supabase.auth.getUser()
    
    if (userError) {
      console.error('Erro ao obter usuário:', userError)
    } else {
      console.log('Usuário autenticado:', currentUser?.id)
    }

    let requestBody
    try {
      requestBody = await req.json()
      console.log('Request body recebido:', JSON.stringify(requestBody, null, 2))
    } catch (parseError) {
      console.error('Erro ao fazer parse do JSON:', parseError)
      throw new Error('Erro ao processar requisição: JSON inválido')
    }
    
    const {
      action,
      paymentId,
      clientId,
      value,
      billingType,
      dueDate,
      description,
      fine,
      interest,
      userId,
      startDate,
      endDate,
      jobId,
    } = requestBody

    // Handle fix and delete payment action (for payments without user_id)
    if (action === 'fixAndDeletePayment' && paymentId && userId) {
      try {
        // Use service role client to bypass RLS
        const serviceRoleClient = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
        )

        // First, verify the payment exists and get its client_id
        const { data: payment, error: fetchError } = await serviceRoleClient
          .from('payments')
          .select('id, client_id, user_id, asaas_payment_id')
          .eq('id', paymentId)
          .single()

        if (fetchError || !payment) {
          throw new Error('Pagamento não encontrado')
        }

        // Verify the client belongs to the user (security check using service role)
        const { data: client, error: clientError } = await serviceRoleClient
          .from('clients')
          .select('id, user_id')
          .eq('id', payment.client_id)
          .single()

        if (clientError || !client) {
          throw new Error('Cliente não encontrado')
        }

        // Verify client belongs to the requesting user
        if (client.user_id !== userId) {
          throw new Error('Você não tem permissão para deletar este pagamento')
        }

        // If payment has asaas_payment_id, delete it from Asaas first
        if (payment.asaas_payment_id) {
          try {
            await deleteAsaasPayment(payment.asaas_payment_id)
          } catch (asaasError) {
            console.error('Erro ao deletar no Asaas (continuando mesmo assim):', asaasError)
            // Continue with local deletion even if Asaas deletion fails
          }
        }

        // Update user_id if it's null
        if (!payment.user_id) {
          const { error: updateError } = await serviceRoleClient
            .from('payments')
            .update({ user_id: userId })
            .eq('id', paymentId)

          if (updateError) {
            console.error('Erro ao atualizar user_id:', updateError)
            throw new Error('Erro ao atualizar user_id do pagamento')
          }
        }

        // Delete the payment using service role
        const { error: deleteError } = await serviceRoleClient
          .from('payments')
          .delete()
          .eq('id', paymentId)

        if (deleteError) {
          throw new Error('Erro ao deletar pagamento: ' + deleteError.message)
        }

        return new Response(
          JSON.stringify({ success: true, message: 'Pagamento deletado com sucesso' }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          },
        )
      } catch (error) {
        console.error('Erro ao corrigir e deletar pagamento:', error)
        return new Response(
          JSON.stringify({
            success: false,
            error: error instanceof Error ? error.message : 'Erro desconhecido',
          }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          },
        )
      }
    }

    // Handle delete subscription action
    if (action === 'deleteSubscription' && requestBody.subscriptionId) {
      try {
        await deleteAsaasSubscription(requestBody.subscriptionId)
        return new Response(
          JSON.stringify({ message: 'Assinatura deletada no Asaas com sucesso' }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          },
        )
      } catch (error) {
        console.error('Erro ao deletar assinatura no Asaas:', error)
        const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido'
        
        // If subscription doesn't exist in Asaas (404), that's OK - return success
        if (errorMessage.includes('404') || errorMessage.includes('não encontrada') || errorMessage.includes('not found')) {
          return new Response(
            JSON.stringify({ message: 'Assinatura não encontrada no Asaas (já foi deletada)' }),
            {
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            },
          )
        }
        
        // For other errors, return success anyway to not block local deletion
        return new Response(
          JSON.stringify({ 
            message: 'Aviso: Erro ao deletar no Asaas, mas continuando',
            warning: errorMessage 
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          },
        )
      }
    }

    // Handle delete payment action
    if (action === 'deletePayment' && paymentId) {
      try {
        await deleteAsaasPayment(paymentId)
        return new Response(
          JSON.stringify({ message: 'Pagamento deletado no Asaas com sucesso' }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          },
        )
      } catch (error) {
        console.error('Erro ao deletar pagamento no Asaas:', error)
        const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido'
        
        // If payment doesn't exist in Asaas (404), that's OK - return success
        if (errorMessage.includes('404') || errorMessage.includes('não encontrado') || errorMessage.includes('not found')) {
          return new Response(
            JSON.stringify({ message: 'Pagamento não encontrado no Asaas (já foi deletado)' }),
            {
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            },
          )
        }
        
        // For other errors, return success anyway to not block local deletion
        return new Response(
          JSON.stringify({ 
            message: 'Aviso: Erro ao deletar no Asaas, mas continuando',
            warning: errorMessage 
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          },
        )
      }
    }

    // For payment creation (no action or action is not deletePayment/fixAndDeletePayment/createSubscription), clientId is required
    if (action !== 'deletePayment' && action !== 'fixAndDeletePayment' && action !== 'createSubscription' && !clientId) {
      throw new Error('ClientId is required')
    }

    console.log('Action recebido:', action, 'Tipo:', typeof action)
    console.log('ClientId recebido:', clientId)
    console.log('Value recebido:', value)
    console.log('StartDate recebido:', startDate)
    console.log('EndDate recebido:', endDate)

    // Handle subscription creation
    if (action === 'createSubscription' || requestBody.action === 'createSubscription') {
      console.log('Processando criação de assinatura...')
      if (!startDate || !endDate) {
        throw new Error('startDate e endDate são obrigatórios para criar assinatura')
      }

      // 1. Get Client Data
      const { data: client, error: clientError } = await supabase
        .from('clients')
        .select('*')
        .eq('id', clientId)
        .single()

      if (clientError || !client) {
        throw new Error('Cliente não encontrado')
      }

      // 2. Ensure Client exists in Asaas
      let asaasCustomerId = client.asaas_customer_id
      if (!asaasCustomerId) {
        try {
          const asaasCustomer = await createAsaasCustomer({
            name: client.name,
            email: client.billing_email || undefined,
            cpfCnpj: client.billing_cpf_cnpj || undefined,
            phone: client.billing_mobile_phone || undefined,
            externalReference: client.id,
          })
          asaasCustomerId = asaasCustomer.id

          // Update client with new ID
          const { error: updateError } = await supabase
            .from('clients')
            .update({ asaas_customer_id: asaasCustomerId })
            .eq('id', clientId)

          if (updateError) {
            console.error('Erro ao atualizar cliente:', updateError)
            throw new Error('Erro ao atualizar cliente no banco de dados')
          }
        } catch (error) {
          console.error('Erro ao criar cliente no Asaas:', error)
          throw new Error(
            `Erro ao vincular cliente ao Asaas: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
          )
        }
      }

      // 3. Create Subscription in Asaas
      if (!asaasCustomerId) {
        throw new Error(
          'Cliente não está vinculado ao Asaas. Vincule o cliente primeiro.',
        )
      }

      let asaasSubscriptionId: string
      try {
        const asaasSubscription = await createAsaasSubscription({
          customer: asaasCustomerId,
          billingType: billingType || 'PIX',
          value: value,
          cycle: 'MONTHLY',
          nextDueDate: startDate,
          endDate: endDate,
          description: description || undefined,
          externalReference: `subscription_${clientId}_${jobId || Date.now()}`,
        })
        asaasSubscriptionId = asaasSubscription.id
      } catch (error) {
        console.error('Erro ao criar assinatura no Asaas:', error)
        throw new Error(
          `Erro ao criar assinatura no Asaas: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        )
      }

      return new Response(
        JSON.stringify({
          subscriptionId: asaasSubscriptionId,
          message: 'Assinatura criada com sucesso',
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      )
    }

    // 1. Get Client Data
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .select('*')
      .eq('id', clientId)
      .single()

    if (clientError || !client) {
      throw new Error('Cliente não encontrado')
    }

    // 2. Ensure Client exists in Asaas
    let asaasCustomerId = client.asaas_customer_id
    let clientUpdated = false

    if (!asaasCustomerId) {
      try {
        // Create customer in Asaas
        const asaasCustomer = await createAsaasCustomer({
          name: client.name,
          email: client.billing_email || undefined,
          cpfCnpj: client.billing_cpf_cnpj || undefined,
          phone: client.billing_mobile_phone || undefined,
          externalReference: client.id,
        })

        asaasCustomerId = asaasCustomer.id

        // Update client with new ID using RLS
        const { error: updateError } = await supabase
          .from('clients')
          .update({ asaas_customer_id: asaasCustomerId })
          .eq('id', clientId)

        if (updateError) {
          console.error('Erro ao atualizar cliente:', updateError)
          throw new Error('Erro ao atualizar cliente no banco de dados')
        }

        clientUpdated = true
      } catch (error) {
        console.error('Erro ao criar cliente no Asaas:', error)
        throw new Error(
          `Erro ao vincular cliente ao Asaas: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        )
      }
    }

    // If no value is provided, we assume this is a "Sync Client" request
    if (!value) {
      return new Response(
        JSON.stringify({
          message: 'Cliente sincronizado com sucesso',
          asaasCustomerId,
          updated: clientUpdated,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      )
    }

    // 3. Create Payment in Asaas
    if (!asaasCustomerId) {
      throw new Error(
        'Cliente não está vinculado ao Asaas. Vincule o cliente primeiro.',
      )
    }

    let asaasPaymentId: string
    let invoiceUrl: string

    try {
      const asaasPayment = await createAsaasPayment({
        customer: asaasCustomerId,
        billingType: billingType,
        value: value,
        dueDate: dueDate,
        description: description || undefined,
        externalReference: `payment_${clientId}_${Date.now()}`,
        fine: requestBody.fine,
        interest: requestBody.interest,
      })

      asaasPaymentId = asaasPayment.id
      invoiceUrl = asaasPayment.invoiceUrl
    } catch (error) {
      console.error('Erro ao criar pagamento no Asaas:', error)
      throw new Error(
        `Erro ao criar pagamento no Asaas: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
      )
    }

    // 4. Insert Payment into Supabase using RLS
    // Use currentUser.id if available, otherwise fallback to userId from request
    const paymentUserId = currentUser?.id || userId
    
    console.log('Criando pagamento com user_id:', paymentUserId)
    
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .insert([
        {
          client_id: clientId,
          user_id: paymentUserId,
          value: value,
          billing_type: billingType,
          due_date: dueDate,
          description: description,
          status: 'pending',
          asaas_payment_id: asaasPaymentId,
          asaas_invoice_url: invoiceUrl,
        },
      ])
      .select()
      .single()

    if (paymentError) {
      console.error('Erro ao salvar pagamento no banco:', paymentError)
      throw new Error('Erro ao salvar pagamento no banco de dados')
    }

    return new Response(JSON.stringify(payment), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Erro na Edge Function:', error)
    console.error('Tipo do erro:', typeof error)
    console.error('Stack do erro:', error instanceof Error ? error.stack : 'N/A')
    
    const errorMessage =
      error instanceof Error ? error.message : 'Erro desconhecido'
    console.error('Mensagem de erro final:', errorMessage)
    
    return new Response(
      JSON.stringify({
        error: errorMessage,
        details: error instanceof Error ? error.stack : undefined,
      }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }
})
