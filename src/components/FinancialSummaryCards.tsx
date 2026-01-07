import { useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react'
import { Payment, Expense, Job } from '@/types'
import {
  filterPaymentsByDateRange,
  filterExpensesByDateRange,
  calculatePeriodComparison,
} from '@/lib/utils'
import { DateRange } from 'react-day-picker'

interface FinancialSummaryCardsProps {
  payments: Payment[]
  expenses: Expense[]
  jobs: Job[]
  dateRange: DateRange | undefined
  compareDateRange?: DateRange | undefined
  compareMode?: boolean
}

export function FinancialSummaryCards({
  payments,
  expenses,
  jobs,
  dateRange,
  compareDateRange,
  compareMode = false,
}: FinancialSummaryCardsProps) {
  const stats = useMemo(() => {
    if (!dateRange?.from || !dateRange?.to) {
      return {
        totalReceived: 0,
        totalExpenses: 0,
        profit: 0,
        currentBalance: 0,
        toReceive: 0,
        overdue: 0,
        pendingExpenses: 0,
        overdueExpenses: 0,
      }
    }

    const filteredPayments = filterPaymentsByDateRange(
      payments,
      dateRange.from!,
      dateRange.to!,
    )
    const filteredExpenses = filterExpensesByDateRange(
      expenses,
      dateRange.from!,
      dateRange.to!,
    )

    // Total received (paid payments)
    const totalReceived = filteredPayments
      .filter((p) => p.status === 'paid')
      .reduce((acc, curr) => {
        // Check if related job requires NF
        const relatedJob = jobs.find(
          (job) =>
            job.clientId === curr.clientId &&
            (curr.description?.includes(job.title) ||
              job.title.includes(curr.description || '')),
        )
        if (relatedJob?.requiresNf) {
          return acc + curr.value * 0.94 // Deduct 6% for NF
        }
        return acc + curr.value
      }, 0)

    // Total expenses (paid expenses)
    const totalExpenses = filteredExpenses
      .filter((e) => e.status === 'paid')
      .reduce((acc, curr) => acc + curr.value, 0)

    // Profit (received - expenses, considering NF)
    const profit = totalReceived - totalExpenses

    // Current balance (all paid payments - all paid expenses, without NF deduction for balance)
    const currentBalance =
      filteredPayments
        .filter((p) => p.status === 'paid')
        .reduce((acc, curr) => acc + curr.value, 0) -
      filteredExpenses
        .filter((e) => e.status === 'paid')
        .reduce((acc, curr) => acc + curr.value, 0)

    // To receive (pending payments)
    const toReceive = filteredPayments
      .filter((p) => p.status === 'pending')
      .reduce((acc, curr) => acc + curr.value, 0)

    // Overdue payments
    const overdue = filteredPayments
      .filter((p) => p.status === 'overdue')
      .reduce((acc, curr) => acc + curr.value, 0)

    // Pending expenses
    const pendingExpenses = filteredExpenses
      .filter((e) => e.status === 'pending')
      .reduce((acc, curr) => acc + curr.value, 0)

    // Overdue expenses
    const overdueExpenses = filteredExpenses
      .filter((e) => e.status === 'overdue')
      .reduce((acc, curr) => acc + curr.value, 0)

    return {
      totalReceived,
      totalExpenses,
      profit,
      currentBalance,
      toReceive,
      overdue,
      pendingExpenses,
      overdueExpenses,
    }
  }, [payments, expenses, jobs, dateRange])

  const comparison = useMemo(() => {
    if (!compareMode || !compareDateRange?.from || !compareDateRange?.to) {
      return null
    }

    const comparePayments = filterPaymentsByDateRange(
      payments,
      compareDateRange.from!,
      compareDateRange.to!,
    )
    const compareExpenses = filterExpensesByDateRange(
      expenses,
      compareDateRange.from!,
      compareDateRange.to!,
    )

    const compareReceived = comparePayments
      .filter((p) => p.status === 'paid')
      .reduce((acc, curr) => {
        const relatedJob = jobs.find(
          (job) =>
            job.clientId === curr.clientId &&
            (curr.description?.includes(job.title) ||
              job.title.includes(curr.description || '')),
        )
        if (relatedJob?.requiresNf) {
          return acc + curr.value * 0.94
        }
        return acc + curr.value
      }, 0)

    const compareExpensesTotal = compareExpenses
      .filter((e) => e.status === 'paid')
      .reduce((acc, curr) => acc + curr.value, 0)

    const compareProfit = compareReceived - compareExpensesTotal

    return calculatePeriodComparison(
      {
        revenue: stats.totalReceived,
        expenses: stats.totalExpenses,
        profit: stats.profit,
      },
      {
        revenue: compareReceived,
        expenses: compareExpensesTotal,
        profit: compareProfit,
      },
    )
  }, [compareMode, compareDateRange, payments, expenses, jobs, stats])

  const formatMoney = (val: number) =>
    val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const formatPercent = (val: number) => {
    const sign = val >= 0 ? '+' : ''
    return `${sign}${val.toFixed(1)}%`
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Recebido */}
      <Card className="bg-[#1A1A1A] text-white border-none shadow-xl">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm text-zinc-400 font-medium">Total Recebido</p>
            <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center">
              <DollarSign className="h-4 w-4 text-emerald-400" />
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-light tracking-tight mb-2">
              {formatMoney(stats.totalReceived)}
            </h2>
            {comparison && (
              <div
                className={`flex items-center gap-1 text-xs ${
                  comparison.revenueChangePercent >= 0
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                }`}
              >
                {comparison.revenueChangePercent >= 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {formatPercent(comparison.revenueChangePercent)}
              </div>
            )}
            <p className="text-xs text-zinc-500 mt-1">
              {stats.profit !== stats.totalReceived - stats.totalExpenses &&
                'Lucro Real (deduzido 6% NF)'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Total de Despesas */}
      <Card className="bg-white dark:bg-card border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm text-muted-foreground font-medium">
              Total de Despesas
            </p>
            <div className="h-8 w-8 rounded-full bg-rose-100 dark:bg-rose-900/20 flex items-center justify-center">
              <TrendingDown className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-light tracking-tight mb-2">
              {formatMoney(stats.totalExpenses)}
            </h2>
            {comparison && (
              <div
                className={`flex items-center gap-1 text-xs ${
                  comparison.expensesChangePercent <= 0
                    ? 'text-emerald-600'
                    : 'text-rose-600'
                }`}
              >
                {comparison.expensesChangePercent <= 0 ? (
                  <ArrowDownRight className="h-3 w-3" />
                ) : (
                  <ArrowUpRight className="h-3 w-3" />
                )}
                {formatPercent(comparison.expensesChangePercent)}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Lucro Líquido */}
      <Card className="bg-white dark:bg-card border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm text-muted-foreground font-medium">
              Lucro Líquido
            </p>
            <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-900/20 flex items-center justify-center">
              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <div>
            <h2
              className={`text-3xl font-light tracking-tight mb-2 ${
                stats.profit >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatMoney(stats.profit)}
            </h2>
            {comparison && (
              <div
                className={`flex items-center gap-1 text-xs ${
                  comparison.profitChangePercent >= 0
                    ? 'text-emerald-600'
                    : 'text-rose-600'
                }`}
              >
                {comparison.profitChangePercent >= 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {formatPercent(comparison.profitChangePercent)}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Saldo Atual */}
      <Card className="bg-white dark:bg-card border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm text-muted-foreground font-medium">
              Saldo Atual
            </p>
            <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
              <DollarSign className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div>
            <h2
              className={`text-3xl font-light tracking-tight mb-2 ${
                stats.currentBalance >= 0
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatMoney(stats.currentBalance)}
            </h2>
            <p className="text-xs text-muted-foreground">
              Receitas pagas - Despesas pagas
            </p>
          </div>
        </CardContent>
      </Card>

      {/* A Receber */}
      <Card className="bg-white dark:bg-card border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm text-muted-foreground font-medium">
              A Receber
            </p>
            <div className="h-8 w-8 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
              <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-light tracking-tight mb-2">
              {formatMoney(stats.toReceive)}
            </h2>
            <p className="text-xs text-muted-foreground">
              Pagamentos pendentes
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Em Atraso */}
      <Card className="bg-white dark:bg-card border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm text-muted-foreground font-medium">
              Em Atraso
            </p>
            <div className="h-8 w-8 rounded-full bg-rose-100 dark:bg-rose-900/20 flex items-center justify-center">
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-light tracking-tight mb-2 text-rose-600 dark:text-rose-400">
              {formatMoney(stats.overdue)}
            </h2>
            <p className="text-xs text-muted-foreground">
              Pagamentos vencidos
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Despesas Pendentes */}
      <Card className="bg-white dark:bg-card border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm text-muted-foreground font-medium">
              Despesas Pendentes
            </p>
            <div className="h-8 w-8 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
              <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-light tracking-tight mb-2">
              {formatMoney(stats.pendingExpenses)}
            </h2>
            <p className="text-xs text-muted-foreground">
              Despesas a pagar
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Despesas Vencidas */}
      <Card className="bg-white dark:bg-card border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm text-muted-foreground font-medium">
              Despesas Vencidas
            </p>
            <div className="h-8 w-8 rounded-full bg-rose-100 dark:bg-rose-900/20 flex items-center justify-center">
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-light tracking-tight mb-2 text-rose-600 dark:text-rose-400">
              {formatMoney(stats.overdueExpenses)}
            </h2>
            <p className="text-xs text-muted-foreground">
              Despesas vencidas
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


