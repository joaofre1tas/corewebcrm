import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Payment, Expense } from '@/types'
import { DateRange } from 'react-day-picker'
import {
  filterPaymentsByDateRange,
  filterExpensesByDateRange,
} from '@/lib/utils'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ExternalLink } from 'lucide-react'
import useCRMStore from '@/stores/useCRMStore'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { toast } from 'sonner'

interface FinancialTransactionsTableProps {
  payments: Payment[]
  expenses: Expense[]
  dateRange: DateRange | undefined
}

type TransactionType = 'all' | 'revenue' | 'expense'
type StatusFilter = 'all' | 'paid' | 'pending' | 'overdue'

export function FinancialTransactionsTable({
  payments,
  expenses,
  dateRange,
}: FinancialTransactionsTableProps) {
  const { deletePayment, deleteExpense } = useCRMStore()
  const [typeFilter, setTypeFilter] = useState<TransactionType>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const transactions = useMemo(() => {
    if (!dateRange?.from || !dateRange?.to) {
      return []
    }

    const filteredPayments = filterPaymentsByDateRange(
      payments,
      dateRange.from,
      dateRange.to,
    )
    const filteredExpenses = filterExpensesByDateRange(
      expenses,
      dateRange.from,
      dateRange.to,
    )

    const paymentTransactions = filteredPayments.map((payment) => ({
      id: payment.id,
      type: 'revenue' as const,
      date: payment.dueDate,
      description: payment.description || 'Pagamento',
      value: payment.value,
      status: payment.status,
      clientId: payment.clientId,
      invoiceUrl: payment.asaasInvoiceUrl,
      paymentId: payment.id,
    }))

    const expenseTransactions = filteredExpenses.map((expense) => ({
      id: expense.id,
      type: 'expense' as const,
      date: expense.dueDate || expense.paymentDate || expense.date,
      description: expense.name || expense.description,
      value: expense.value,
      status: expense.status,
      category: expense.category,
      expenseId: expense.id,
    }))

    let allTransactions = [...paymentTransactions, ...expenseTransactions]

    // Apply filters
    if (typeFilter !== 'all') {
      allTransactions = allTransactions.filter((t) => t.type === typeFilter)
    }

    if (statusFilter !== 'all') {
      allTransactions = allTransactions.filter((t) => t.status === statusFilter)
    }

    // Sort by date (most recent first)
    return allTransactions.sort((a, b) => {
      const dateA = parseISO(a.date)
      const dateB = parseISO(b.date)
      return dateB.getTime() - dateA.getTime()
    })
  }, [payments, expenses, dateRange, typeFilter, statusFilter])

  const handleDelete = async (transaction: typeof transactions[0]) => {
    try {
      if (transaction.type === 'revenue') {
        await deletePayment(transaction.id)
        toast.success('Cobrança excluída com sucesso!')
      } else {
        await deleteExpense(transaction.id)
        toast.success('Despesa excluída com sucesso!')
      }
    } catch (error) {
      console.error('Erro ao excluir:', error)
      toast.error('Erro ao excluir.')
    }
  }

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const getStatusBadge = (status: string, type: 'revenue' | 'expense') => {
    const statusLabels: Record<string, string> = {
      paid: type === 'revenue' ? 'Pago' : 'Paga',
      pending: 'Pendente',
      overdue: type === 'revenue' ? 'Vencido' : 'Vencida',
      canceled: 'Cancelado',
    }

    const statusColors: Record<string, string> = {
      paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300',
      pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
      overdue: 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300',
      canceled: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    }

    return (
      <Badge className={statusColors[status] || ''}>
        {statusLabels[status] || status}
      </Badge>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle>Movimentações Financeiras</CardTitle>
          <div className="flex gap-2">
            <Select
              value={typeFilter}
              onValueChange={(value) => setTypeFilter(value as TransactionType)}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tudo</SelectItem>
                <SelectItem value="revenue">Receitas</SelectItem>
                <SelectItem value="expense">Despesas</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as StatusFilter)}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="paid">Pago/Paga</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="overdue">Vencido/Vencida</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                    Nenhuma movimentação encontrada
                  </TableCell>
                </TableRow>
              ) : (
                transactions.map((transaction) => (
                  <TableRow key={`${transaction.type}-${transaction.id}`}>
                    <TableCell>
                      {format(parseISO(transaction.date), 'dd/MM/yyyy', {
                        locale: ptBR,
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          transaction.type === 'revenue'
                            ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400'
                            : 'border-rose-500 text-rose-700 dark:text-rose-400'
                        }
                      >
                        {transaction.type === 'revenue' ? 'Receita' : 'Despesa'}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[300px] truncate">
                      {transaction.description}
                      {transaction.type === 'expense' && 'category' in transaction && (
                        <span className="text-xs text-muted-foreground ml-2">
                          ({transaction.category})
                        </span>
                      )}
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium ${
                        transaction.type === 'revenue'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {transaction.type === 'revenue' ? '+' : '-'}
                      {formatCurrency(transaction.value)}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(transaction.status, transaction.type)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {transaction.type === 'revenue' &&
                          'invoiceUrl' in transaction &&
                          transaction.invoiceUrl && (
                            <Button
                              variant="ghost"
                              size="sm"
                              asChild
                              className="h-8 w-8 p-0"
                            >
                              <a
                                href={transaction.invoiceUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </Button>
                          )}
                        <DeleteConfirmDialog
                          title={`Excluir ${transaction.type === 'revenue' ? 'Cobrança' : 'Despesa'}`}
                          description={`Tem certeza que deseja excluir "${transaction.description}"? Esta ação não pode ser desfeita.`}
                          onConfirm={() => handleDelete(transaction)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

