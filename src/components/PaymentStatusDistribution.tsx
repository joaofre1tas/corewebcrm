import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { Payment } from '@/types'
import { DateRange } from 'react-day-picker'
import { filterPaymentsByDateRange } from '@/lib/utils'
import { Button } from '@/components/ui/button'

interface PaymentStatusDistributionProps {
  payments: Payment[]
  dateRange: DateRange | undefined
}

export function PaymentStatusDistribution({
  payments,
  dateRange,
}: PaymentStatusDistributionProps) {
  const [chartType, setChartType] = useState<'bar' | 'pie'>('pie')

  const chartData = useMemo(() => {
    if (!dateRange?.from || !dateRange?.to) {
      return []
    }

    const filteredPayments = filterPaymentsByDateRange(
      payments,
      dateRange.from,
      dateRange.to,
    )

    const statusMap: Record<string, { name: string; value: number }> = {
      paid: { name: 'Pago', value: 0 },
      pending: { name: 'Pendente', value: 0 },
      overdue: { name: 'Vencido', value: 0 },
      canceled: { name: 'Cancelado', value: 0 },
    }

    filteredPayments.forEach((payment) => {
      if (statusMap[payment.status]) {
        statusMap[payment.status].value += payment.value
      }
    })

    const total = Object.values(statusMap).reduce(
      (sum, item) => sum + item.value,
      0,
    )

    return Object.values(statusMap)
      .map((item) => ({
        ...item,
        percentage: total > 0 ? (item.value / total) * 100 : 0,
      }))
      .filter((item) => item.value > 0)
  }, [payments, dateRange])

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const COLORS: Record<string, string> = {
    Pago: '#10b981',
    Pendente: '#f59e0b',
    Vencido: '#ef4444',
    Cancelado: '#6b7280',
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Distribuição de Status de Pagamentos</CardTitle>
          <div className="flex gap-2">
            <Button
              variant={chartType === 'bar' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChartType('bar')}
            >
              Barras
            </Button>
            <Button
              variant={chartType === 'pie' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChartType('pie')}
            >
              Pizza
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="flex items-center justify-center h-[350px] text-muted-foreground">
            Nenhum dado disponível para o período selecionado
          </div>
        ) : chartType === 'bar' ? (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis tickFormatter={formatCurrency} />
              <Tooltip
                formatter={(value: number, name: string) => [
                  formatCurrency(value),
                  name === 'value' ? 'Valor' : 'Percentual',
                ]}
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                }}
              />
              <Legend />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percentage }) =>
                  `${name}: ${percentage.toFixed(0)}%`
                }
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[entry.name] || '#6b7280'}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number, name: string, props: any) => [
                  formatCurrency(value),
                  `${props.payload.percentage.toFixed(1)}%`,
                ]}
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}


