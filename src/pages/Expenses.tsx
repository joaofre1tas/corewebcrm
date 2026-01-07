import { useState, useMemo } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import useCRMStore from '@/stores/useCRMStore'
import { supabase } from '@/lib/supabase/client'
import { Search, Plus, Calendar } from 'lucide-react'
import { format, parseISO, addDays, addWeeks, addMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { AddExpenseDialog } from '@/components/AddExpenseDialog'
import { EditExpenseDialog } from '@/components/EditExpenseDialog'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { ExpenseDetailDialog } from '@/components/ExpenseDetailDialog'
import { PaymentValueModal } from '@/components/PaymentValueModal'
import { ExportDialog } from '@/components/ExportDialog'
import {
  ExpensePaymentMethod,
  ExpenseStatus,
  Expense,
} from '@/types'

export default function Expenses() {
  const { expenses, jobs, deleteExpense, updateExpense, expenseCategories, fetchExpenses, addExpense } = useCRMStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('all')
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null)
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [paymentValueModalOpen, setPaymentValueModalOpen] = useState(false)
  const [expenseToPay, setExpenseToPay] = useState<Expense | null>(null)
  const [pendingStatusChange, setPendingStatusChange] = useState<{ id: string; status: ExpenseStatus } | null>(null)

  const getJobTitle = (jobId: string | null | undefined) => {
    if (!jobId) return null
    return jobs.find((j) => j.id === jobId)?.title || 'Projeto não encontrado'
  }

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const matchesSearch =
        expense.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getJobTitle(expense.jobId)
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase())

      const matchesCategory =
        categoryFilter === 'all' || expense.category === categoryFilter

      const matchesStatus =
        statusFilter === 'all' || expense.status === statusFilter

      const matchesPaymentMethod =
        paymentMethodFilter === 'all' ||
        expense.paymentMethod === paymentMethodFilter

      return (
        matchesSearch &&
        matchesCategory &&
        matchesStatus &&
        matchesPaymentMethod
      )
    })
  }, [expenses, searchTerm, categoryFilter, statusFilter, paymentMethodFilter, jobs])

  const handleDelete = async (id: string) => {
    try {
      await deleteExpense(id)
      toast.success('Despesa removida com sucesso.')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao remover despesa.')
    }
  }

  const handleStatusChange = async (id: string, newStatus: ExpenseStatus) => {
    try {
      const expense = expenses.find((e) => e.id === id)
      if (!expense) return

      // Se está mudando de overdue para paid, mostrar modal para valor real
      if (expense.status === 'overdue' && newStatus === 'paid') {
        setExpenseToPay(expense)
        setPendingStatusChange({ id, status: newStatus })
        setPaymentValueModalOpen(true)
        return
      }

      // Se está marcando como paga, definir data de pagamento
      if (newStatus === 'paid') {
        const todayStr = new Date().toISOString().split('T')[0]
        // Se a despesa não tem originalValue, salvar o valor atual como original
        const originalValue = expense.originalValue != null ? expense.originalValue : expense.value
        
        // Atualizar via Supabase diretamente para garantir que original_value seja salvo
        const updateData: any = {
          status: newStatus,
          payment_date: todayStr,
        }
        
        // Tentar adicionar original_value
        updateData.original_value = originalValue
        
        let { error: updateError } = await supabase
          .from('expenses')
          .update(updateData)
          .eq('id', id)
          .select()
        
        // Se der erro por campo não existir, tentar sem original_value
        if (updateError && (updateError.message?.includes('original_value') || updateError.code === '42703' || updateError.message?.includes('column "original_value" does not exist'))) {
          delete updateData.original_value
          const retryResult = await supabase
            .from('expenses')
            .update(updateData)
            .eq('id', id)
            .select()
          
          if (retryResult.error) {
            throw retryResult.error
          }
        } else if (updateError) {
          throw updateError
        }
        
        // Recarregar despesas
        await fetchExpenses()
        
        // Se é uma despesa recorrente, criar a próxima
        if (expense.isRecurring && 
            expense.recurrenceInterval && 
            expense.recurrenceType &&
            expense.dueDate) {
          try {
            // Calcular a próxima data baseada na recorrência
            const currentDueDate = parseISO(expense.dueDate)
            let nextDueDate: Date

            switch (expense.recurrenceType) {
              case 'days':
                nextDueDate = addDays(
                  currentDueDate,
                  expense.recurrenceInterval
                )
                break
              case 'weeks':
                nextDueDate = addWeeks(
                  currentDueDate,
                  expense.recurrenceInterval
                )
                break
              case 'months':
                nextDueDate = addMonths(
                  currentDueDate,
                  expense.recurrenceInterval
                )
                break
              default:
                toast.success('Despesa marcada como paga!')
                return // Não criar próxima despesa se tipo de recorrência inválido
            }

            // Verificar se há data final de recorrência e se a próxima data ultrapassa
            if (expense.recurrenceEndDate) {
              const endDate = parseISO(expense.recurrenceEndDate)
              if (nextDueDate > endDate) {
                toast.success('Despesa marcada como paga! Recorrência finalizada.')
                return
              }
            }

            // Criar nova despesa com a mesma configuração, mas com nova data
            await addExpense({
              name: expense.name,
              value: expense.value,
              description: expense.description || '',
              date: format(nextDueDate, 'yyyy-MM-dd'),
              category: expense.category,
              paymentMethod: expense.paymentMethod,
              status: 'pending',
              dueDate: format(nextDueDate, 'yyyy-MM-dd'),
              isRecurring: true,
              recurrenceInterval: expense.recurrenceInterval,
              recurrenceType: expense.recurrenceType,
              recurrenceEndDate: expense.recurrenceEndDate || undefined,
              jobId: expense.jobId || undefined,
            })

            toast.success('Despesa marcada como paga e próxima despesa recorrente criada!')
          } catch (error) {
            console.error('Erro ao criar próxima despesa recorrente:', error)
            toast.success('Despesa marcada como paga!')
            // Não lançar erro para não quebrar o fluxo principal
          }
        } else {
          toast.success('Despesa marcada como paga!')
        }
      } else if (newStatus === 'pending') {
        // Se está mudando para pendente, remover data de pagamento
        await updateExpense(id, {
          status: newStatus,
          paymentDate: null,
        })
        toast.success('Despesa marcada como pendente.')
      } else {
        // Para outros status (overdue), apenas atualizar
        await updateExpense(id, {
          status: newStatus,
        })
        toast.success('Status atualizado.')
      }
    } catch (error) {
      console.error(error)
      toast.error('Erro ao atualizar status.')
    }
  }

  const handleConfirmPayment = async (realValue: number) => {
    if (!expenseToPay) return

    try {
      const today = new Date().toISOString().split('T')[0]
      // Manter o original_value se já existir, senão usar o valor atual ANTES da atualização como original
      // Isso garante que sempre teremos o valor original para comparação
      // Se originalValue é null/undefined, significa que a despesa foi criada antes da migration
      // Nesse caso, usamos o valor atual como original
      const originalValue = expenseToPay.originalValue != null ? expenseToPay.originalValue : expenseToPay.value
      
      console.log('Pagando despesa:', {
        id: expenseToPay.id,
        valorAtual: expenseToPay.value,
        valorOriginal: expenseToPay.originalValue,
        valorPago: realValue,
        originalValueASalvar: originalValue
      })
      
      // Preparar dados de atualização
      const updateData: any = {
        value: realValue,
        status: 'paid',
        payment_date: today,
      }
      
      // Tentar adicionar original_value (pode não existir se migration não foi aplicada)
      // Vamos tentar com e sem o campo
      updateData.original_value = originalValue
      
      // Atualizar valor e status
      let { error } = await supabase
        .from('expenses')
        .update(updateData)
        .eq('id', expenseToPay.id)
        .select()

      // Se der erro por campo não existir, tentar sem original_value
      if (error && (error.message?.includes('original_value') || error.code === '42703' || error.message?.includes('column "original_value" does not exist'))) {
        console.warn('Campo original_value não existe, atualizando sem ele')
        delete updateData.original_value
        const retryResult = await supabase
          .from('expenses')
          .update(updateData)
          .eq('id', expenseToPay.id)
          .select()
        
        if (retryResult.error) {
          console.error('Erro ao atualizar despesa (retry):', retryResult.error)
          throw retryResult.error
        }
      } else if (error) {
        console.error('Erro ao atualizar despesa:', error)
        throw error
      }

      // Recarregar despesas para atualizar o estado
      await fetchExpenses()
      
      // Se é uma despesa recorrente, criar a próxima
      if (expenseToPay.isRecurring && 
          expenseToPay.recurrenceInterval && 
          expenseToPay.recurrenceType &&
          expenseToPay.dueDate) {
        try {
          // Calcular a próxima data baseada na recorrência
          const currentDueDate = parseISO(expenseToPay.dueDate)
          let nextDueDate: Date

          switch (expenseToPay.recurrenceType) {
            case 'days':
              nextDueDate = addDays(
                currentDueDate,
                expenseToPay.recurrenceInterval
              )
              break
            case 'weeks':
              nextDueDate = addWeeks(
                currentDueDate,
                expenseToPay.recurrenceInterval
              )
              break
            case 'months':
              nextDueDate = addMonths(
                currentDueDate,
                expenseToPay.recurrenceInterval
              )
              break
            default:
              toast.success('Despesa marcada como paga com valor atualizado!')
              return
          }

          // Verificar se há data final de recorrência e se a próxima data ultrapassa
          if (expenseToPay.recurrenceEndDate) {
            const endDate = parseISO(expenseToPay.recurrenceEndDate)
            if (nextDueDate > endDate) {
              toast.success('Despesa marcada como paga com valor atualizado! Recorrência finalizada.')
              return
            }
          }

          // Criar nova despesa com a mesma configuração, mas com nova data
          await addExpense({
            name: expenseToPay.name,
            value: realValue, // Usar o valor pago como base para a próxima
            description: expenseToPay.description || '',
            date: format(nextDueDate, 'yyyy-MM-dd'),
            category: expenseToPay.category,
            paymentMethod: expenseToPay.paymentMethod,
            status: 'pending',
            dueDate: format(nextDueDate, 'yyyy-MM-dd'),
            isRecurring: true,
            recurrenceInterval: expenseToPay.recurrenceInterval,
            recurrenceType: expenseToPay.recurrenceType,
            recurrenceEndDate: expenseToPay.recurrenceEndDate || undefined,
            jobId: expenseToPay.jobId || undefined,
          })

          toast.success('Despesa marcada como paga com valor atualizado e próxima despesa recorrente criada!')
        } catch (error) {
          console.error('Erro ao criar próxima despesa recorrente:', error)
          toast.success('Despesa marcada como paga com valor atualizado!')
          // Não lançar erro para não quebrar o fluxo principal
        }
      } else {
        toast.success('Despesa marcada como paga com valor atualizado!')
      }
      setPaymentValueModalOpen(false)
      setExpenseToPay(null)
      setPendingStatusChange(null)
    } catch (error) {
      console.error('Erro ao atualizar despesa:', error)
      toast.error('Erro ao atualizar despesa.')
      // Limpar estado pendente em caso de erro
      setPendingStatusChange(null)
    }
  }

  const getStatusBadge = (status: ExpenseStatus) => {
    switch (status) {
      case 'paid':
        return (
          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
            Paga
          </Badge>
        )
      case 'pending':
        return (
          <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
            Pendente
          </Badge>
        )
      case 'overdue':
        return (
          <Badge className="bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300">
            Vencida
          </Badge>
        )
      default:
        return <Badge>{status}</Badge>
    }
  }

  const getCategoryBadge = (category: string) => {
    return (
      <Badge variant="outline" className="font-normal">
        {category}
      </Badge>
    )
  }

  const paymentMethods: ExpensePaymentMethod[] = ['PIX', 'BOLETO', 'CARTAO_CREDITO']

  const getPaymentMethodLabel = (method: ExpensePaymentMethod) => {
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

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-normal tracking-tight mb-2 text-foreground">
            Despesas
          </h1>
          <p className="text-muted-foreground">
            Gerencie todas as suas despesas e saídas financeiras.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportDialog
            type="expenses"
            expenses={expenses}
            defaultFormat="excel"
          />
          <AddExpenseDialog
            trigger={
              <Button className="rounded-full bg-black text-white hover:bg-black/80">
                <Plus className="mr-2 h-4 w-4" /> Nova Despesa
              </Button>
            }
          />
        </div>
      </div>

      {/* Filters */}
      <Card className="border-none shadow-sm bg-white dark:bg-card">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por descrição ou projeto..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {expenseCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.name}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="paid">Paga</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="overdue">Vencida</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={paymentMethodFilter}
              onValueChange={setPaymentMethodFilter}
            >
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Forma de pagamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as formas</SelectItem>
                {paymentMethods.map((method) => (
                  <SelectItem key={method} value={method}>
                    {getPaymentMethodLabel(method)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Expenses Table */}
      <Card className="border-none shadow-sm bg-white dark:bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow className="hover:bg-transparent border-none">
              <TableHead className="pl-6">Nome</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Data de Vencimento</TableHead>
              <TableHead>Data de Pagamento</TableHead>
              <TableHead>Forma de Pagamento</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead className="text-right pr-6">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
              {filteredExpenses.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center h-24 text-muted-foreground"
                >
                  Nenhuma despesa encontrada.
                </TableCell>
              </TableRow>
            ) : (
              filteredExpenses.map((expense) => (
                <TableRow
                  key={expense.id}
                  className="hover:bg-muted/30 border-b border-muted/50 last:border-0 transition-colors"
                >
                  <TableCell className="font-medium pl-6">
                    <button
                      onClick={() => {
                        setSelectedExpense(expense)
                        setDetailDialogOpen(true)
                      }}
                      className="text-left hover:underline cursor-pointer"
                    >
                      {expense.name}
                    </button>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={expense.status}
                      onValueChange={(value) =>
                        handleStatusChange(expense.id, value as ExpenseStatus)
                      }
                    >
                      <SelectTrigger className="w-[140px] h-8 border-none shadow-none hover:bg-muted/50">
                        <SelectValue>
                          {getStatusBadge(expense.status)}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pendente</SelectItem>
                        <SelectItem value="paid">Paga</SelectItem>
                        <SelectItem value="overdue">Vencida</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    {expense.dueDate ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {format(parseISO(expense.dueDate), 'dd/MM/yyyy')}
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground/50">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {expense.paymentDate ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {format(parseISO(expense.paymentDate), 'dd/MM/yyyy')}
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground/50">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {getPaymentMethodLabel(expense.paymentMethod)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-semibold">
                          {expense.value.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                        </span>
                        {expense.status === 'paid' && (
                          <span className="text-xs text-muted-foreground">Valor Pago</span>
                        )}
                      </div>
                      {expense.status === 'paid' && 
                       expense.originalValue != null && 
                       expense.originalValue !== expense.value && (
                        <div className="text-xs mt-2 pt-2 border-t border-muted/50 w-full">
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="line-through text-muted-foreground">
                              {expense.originalValue.toLocaleString('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              })}
                            </span>
                            <span className="text-xs text-muted-foreground">Valor Original</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <div className="flex items-center justify-end gap-2">
                      <EditExpenseDialog expense={expense} />
                      <DeleteConfirmDialog
                        title="Excluir Despesa"
                        description={`Tem certeza que deseja excluir "${expense.name}"?`}
                        onConfirm={() => handleDelete(expense.id)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <ExpenseDetailDialog
        expense={selectedExpense}
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
      />

      {expenseToPay && (
        <PaymentValueModal
          open={paymentValueModalOpen}
          onOpenChange={(open) => {
            setPaymentValueModalOpen(open)
            if (!open) {
              // Se o modal foi fechado sem confirmar, limpar estados
              setExpenseToPay(null)
              setPendingStatusChange(null)
            }
          }}
          originalValue={expenseToPay.value}
          onConfirm={handleConfirmPayment}
        />
      )}
    </div>
  )
}

