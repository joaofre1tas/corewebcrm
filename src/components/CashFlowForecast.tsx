import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { Payment, Expense, Job } from '@/types'
import { calculateCashFlowForecast, getContractsEndingSoon } from '@/lib/utils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { AlertCircle } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface CashFlowForecastProps {
  payments: Payment[]
  expenses: Expense[]
  jobs: Job[]
}

export function CashFlowForecast({
  payments,
  expenses,
  jobs,
}: CashFlowForecastProps) {
  const [forecastMonths, setForecastMonths] = useState<number>(6)

  const forecastData = useMemo(() => {
    return calculateCashFlowForecast(payments, expenses, jobs, forecastMonths)
  }, [payments, expenses, jobs, forecastMonths])

  const contractsEnding = useMemo(() => {
    return getContractsEndingSoon(jobs, 30)
  }, [jobs])

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle>Previsibilidade de Caixa</CardTitle>
          <Select
            value={forecastMonths.toString()}
            onValueChange={(value) => setForecastMonths(Number(value))}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3">3 meses</SelectItem>
              <SelectItem value="6">6 meses</SelectItem>
              <SelectItem value="12">12 meses</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {contractsEnding.length > 0 && (
          <div className="mb-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-amber-900 dark:text-amber-100 mb-2">
                  Contratos Terminando nos Próximos 30 Dias
                </h4>
                <div className="space-y-2">
                  {contractsEnding.map((contract) => (
                    <div
                      key={contract.job.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <div>
                        <span className="font-medium">
                          {contract.job.title}
                        </span>
                        <span className="text-muted-foreground ml-2">
                          - {contract.daysUntilEnd} dias restantes
                        </span>
                      </div>
                      <Badge variant="outline" className="text-amber-700 dark:text-amber-300">
                        -{formatCurrency(contract.monthlyRevenue)}/mês
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {forecastData.length === 0 ? (
          <div className="flex items-center justify-center h-[350px] text-muted-foreground">
            Nenhum dado disponível para previsão
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={forecastData}>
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
              <Line
                type="monotone"
                dataKey="revenue"
                name="Receitas Previstas"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ fill: '#10b981', r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="expenses"
                name="Despesas Previstas"
                stroke="#ef4444"
                strokeWidth={2}
                dot={{ fill: '#ef4444', r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="balance"
                name="Saldo Projetado"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ fill: '#3b82f6', r: 4 }}
                strokeDasharray="5 5"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}


