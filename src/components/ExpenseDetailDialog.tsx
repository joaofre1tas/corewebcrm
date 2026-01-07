import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Expense } from '@/types'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import useCRMStore from '@/stores/useCRMStore'

interface ExpenseDetailDialogProps {
  expense: Expense | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ExpenseDetailDialog({
  expense,
  open,
  onOpenChange,
}: ExpenseDetailDialogProps) {
  const { jobs } = useCRMStore()

  if (!expense) return null

  const getJobTitle = (jobId: string | null | undefined) => {
    if (!jobId) return null
    return jobs.find((j) => j.id === jobId)?.title || 'Projeto não encontrado'
  }

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'PIX':
        return 'Pix'
      case 'BOLETO':
        return 'Boleto'
      case 'CARTAO_CREDITO':
        return 'Cartão de Crédito'
      default:
        return method
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'paid':
        return 'Paga'
      case 'pending':
        return 'Pendente'
      case 'overdue':
        return 'Vencida'
      default:
        return status
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{expense.name}</DialogTitle>
          <DialogDescription>Detalhes da despesa</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-1">
              Descrição
            </h4>
            <p className="text-sm">{expense.description || 'Sem descrição'}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-2">
                {expense.status === 'paid' ? 'Valor Pago' : 'Valor'}
              </h4>
              <p className="text-base font-semibold mb-3">
                {expense.value.toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })}
              </p>
              {expense.originalValue != null && 
               expense.originalValue !== expense.value && 
               expense.status === 'paid' && (
                <div className="mt-3 pt-3 border-t border-muted/50">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Valor Original</p>
                    <p className="text-sm line-through text-muted-foreground">
                      {expense.originalValue.toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-1">
                Status
              </h4>
              <Badge
                className={
                  expense.status === 'paid'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
                    : expense.status === 'pending'
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300'
                }
              >
                {getStatusLabel(expense.status)}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {expense.dueDate && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">
                  Data de Vencimento
                </h4>
                <p className="text-sm">
                  {format(parseISO(expense.dueDate), 'dd/MM/yyyy')}
                </p>
              </div>
            )}

            {expense.paymentDate && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">
                  Data de Pagamento
                </h4>
                <p className="text-sm">
                  {format(parseISO(expense.paymentDate), 'dd/MM/yyyy')}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-1">
                Categoria
              </h4>
              <Badge variant="outline" className="font-normal">
                {expense.category}
              </Badge>
            </div>

            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-1">
                Forma de Pagamento
              </h4>
              <Badge variant="outline" className="font-normal">
                {getPaymentMethodLabel(expense.paymentMethod)}
              </Badge>
            </div>
          </div>

          {expense.jobId && (
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-1">
                Projeto Vinculado
              </h4>
              <p className="text-sm">{getJobTitle(expense.jobId)}</p>
            </div>
          )}

          {expense.isRecurring && (
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-1">
                Recorrência
              </h4>
              <p className="text-sm">
                A cada {expense.recurrenceInterval}{' '}
                {expense.recurrenceType === 'days'
                  ? 'dia(s)'
                  : expense.recurrenceType === 'weeks'
                    ? 'semana(s)'
                    : 'mês(es)'}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

