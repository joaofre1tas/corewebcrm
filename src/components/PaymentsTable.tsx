import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { PaymentStatusBadge } from '@/components/PaymentStatusBadge'
import { Payment } from '@/types'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  ExternalLink,
  FileText,
  CreditCard,
  Banknote,
  QrCode,
} from 'lucide-react'
import useCRMStore from '@/stores/useCRMStore'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { toast } from 'sonner'

interface PaymentsTableProps {
  payments: Payment[]
}

export function PaymentsTable({ payments }: PaymentsTableProps) {
  const { deletePayment } = useCRMStore()

  const handleDelete = async (id: string, description: string) => {
    try {
      console.log('Iniciando exclusão de cobrança:', id, description)
      await deletePayment(id)
      console.log('Cobrança excluída com sucesso')
      toast.success(`Cobrança "${description || 'Cobrança Avulsa'}" excluída com sucesso!`)
    } catch (error: any) {
      console.error('Erro ao excluir cobrança:', error)
      const errorMessage = error?.message || 'Erro desconhecido ao excluir cobrança'
      toast.error(errorMessage)
    }
  }

  const getBillingIcon = (type: string) => {
    switch (type) {
      case 'CREDIT_CARD':
        return <CreditCard className="h-4 w-4 text-muted-foreground" />
      case 'BOLETO':
        return <Banknote className="h-4 w-4 text-muted-foreground" />
      case 'PIX':
        return <QrCode className="h-4 w-4 text-muted-foreground" />
      default:
        return <FileText className="h-4 w-4 text-muted-foreground" />
    }
  }

  const formatBillingType = (type: string) => {
    switch (type) {
      case 'CREDIT_CARD':
        return 'Cartão de Crédito'
      case 'BOLETO':
        return 'Boleto'
      case 'PIX':
        return 'Pix'
      default:
        return type
    }
  }

  return (
    <Card className="border-none shadow-sm bg-white dark:bg-card overflow-hidden">
      <CardContent className="p-0">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow className="hover:bg-transparent border-none">
              <TableHead className="pl-6">Descrição</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead>Método</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right pr-6">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-muted-foreground"
                >
                  Nenhum pagamento registrado.
                </TableCell>
              </TableRow>
            ) : (
              payments.map((payment) => (
                <TableRow
                  key={payment.id}
                  className="hover:bg-muted/30 border-b border-muted/50 last:border-0"
                >
                  <TableCell className="pl-6 font-medium">
                    {payment.description || 'Cobrança Avulsa'}
                    {payment.asaasPaymentId && (
                      <div className="text-[10px] text-muted-foreground font-mono">
                        {payment.asaasPaymentId}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {format(parseISO(payment.dueDate), 'dd/MM/yyyy')}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getBillingIcon(payment.billingType)}
                      <span className="text-sm">
                        {formatBillingType(payment.billingType)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    {payment.value.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={payment.status} />
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <div className="flex items-center justify-end gap-2">
                      {payment.asaasInvoiceUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          asChild
                          className="rounded-full h-8 px-3 text-xs"
                        >
                          <a
                            href={payment.asaasInvoiceUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Ver Fatura
                            <ExternalLink className="ml-2 h-3 w-3" />
                          </a>
                        </Button>
                      )}
                      <DeleteConfirmDialog
                        title="Excluir Cobrança"
                        description={`Tem certeza que deseja excluir a cobrança "${payment.description || 'Cobrança Avulsa'}"? Esta ação não pode ser desfeita.`}
                        onConfirm={() => handleDelete(payment.id, payment.description || 'Cobrança Avulsa')}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
