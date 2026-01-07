import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Line,
} from 'recharts'
import { Payment, Expense } from '@/types'
import { DateRange } from 'react-day-picker'
import {
  filterPaymentsByDateRange,
  filterExpensesByDateRange,
  groupPaymentsByMonth,
  groupExpensesByMonth,
} from '@/lib/utils'
import { eachMonthOfInterval, format, startOfMonth, endOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface CashFlowChartProps {
  payments: Payment[]
  expenses: Expense[]
  dateRange: DateRange | undefined
}

export function CashFlowChart({
  payments,
  expenses,
  dateRange,
}: CashFlowChartProps) {
  const chartData = useMemo(() => {
    if (!dateRange?.from || !dateRange?.to) {
      return []
    }

    const months = eachMonthOfInterval({
      start: startOfMonth(dateRange.from),
      end: endOfMonth(dateRange.to),
    })

    const paymentsByMonth = groupPaymentsByMonth(
      filterPaymentsByDateRange(payments, dateRange.from, dateRange.to),
      dateRange.from,
      dateRange.to,
    )

    const expensesByMonth = groupExpensesByMonth(
      filterExpensesByDateRange(expenses, dateRange.from, dateRange.to),
      dateRange.from,
      dateRange.to,
    )

    return months.map((month) => {
      const monthKey = format(month, 'yyyy-MM')
      const revenue = paymentsByMonth[monthKey] || 0
      const expenses = expensesByMonth[monthKey] || 0
      const profit = revenue - expenses

      return {
        month: format(month, 'MMM yyyy', { locale: ptBR }),
        Receitas: revenue,
        Despesas: expenses,
        Lucro: profit,
      }
    })
  }, [payments, expenses, dateRange])

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fluxo de Caixa</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={formatCurrency} />
            <Tooltip
              formatter={(value: number) => formatCurrency(value)}
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
              }}
            />
            <Legend />
            <Bar dataKey="Receitas" fill="#10b981" />
            <Bar dataKey="Despesas" fill="#ef4444" />
            <Line
              type="monotone"
              dataKey="Lucro"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={{ fill: '#3b82f6', r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

