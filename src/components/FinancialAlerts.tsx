import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, Clock, TrendingDown } from 'lucide-react'
import { Payment, Expense, Job, Client } from '@/types'
import { getContractsEndingSoon } from '@/lib/utils'
import { format, parseISO, isBefore, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface FinancialAlertsProps {
  payments: Payment[]
  expenses: Expense[]
  jobs: Job[]
  clients: Client[]
}

export function FinancialAlerts({
  payments,
  expenses,
  jobs,
  clients,
}: FinancialAlertsProps) {
  const alerts = useMemo(() => {
    const alertsList: Array<{
      type: 'warning' | 'error' | 'info'
      title: string
      description: string
      count: number
      value?: number
    }> = []

    // Overdue payments
    const overduePayments = payments.filter((p) => p.status === 'overdue')
    if (overduePayments.length > 0) {
      const totalOverdue = overduePayments.reduce(
        (sum, p) => sum + p.value,
        0,
      )
      alertsList.push({
        type: 'error',
        title: 'Pagamentos Vencidos',
        description: `${overduePayments.length} pagamento(s) vencido(s) precisam de atenção`,
        count: overduePayments.length,
        value: totalOverdue,
      })
    }

    // Overdue expenses
    const overdueExpenses = expenses.filter((e) => e.status === 'overdue')
    if (overdueExpenses.length > 0) {
      const totalOverdue = overdueExpenses.reduce(
        (sum, e) => sum + e.value,
        0,
      )
      alertsList.push({
        type: 'error',
        title: 'Despesas Vencidas',
        description: `${overdueExpenses.length} despesa(s) vencida(s) precisam ser pagas`,
        count: overdueExpenses.length,
        value: totalOverdue,
      })
    }

    // Overdue jobs
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const overdueJobs = jobs.filter((job) => {
      if (
        !job.deliveryDate ||
        job.status === 'Entregue' ||
        job.status === 'Cancelado'
      ) {
        return false
      }
      const deliveryDate = parseISO(job.deliveryDate)
      deliveryDate.setHours(0, 0, 0, 0)
      return isBefore(deliveryDate, today)
    })
    if (overdueJobs.length > 0) {
      alertsList.push({
        type: 'error',
        title: 'Projetos Atrasados',
        description: `${overdueJobs.length} projeto(s) estão com data de entrega vencida`,
        count: overdueJobs.length,
      })
    }

    // Contracts ending soon
    const contractsEnding = getContractsEndingSoon(jobs, 30)
    if (contractsEnding.length > 0) {
      const totalImpact = contractsEnding.reduce(
        (sum, c) => sum + c.monthlyRevenue,
        0,
      )
      alertsList.push({
        type: 'warning',
        title: 'Contratos Terminando',
        description: `${contractsEnding.length} contrato(s) terminando nos próximos 30 dias`,
        count: contractsEnding.length,
        value: totalImpact,
      })
    }

    // Clients with many pending payments
    const clientsWithPending = clients
      .map((client) => {
        const clientPayments = payments.filter(
          (p) => p.clientId === client.id && p.status === 'pending',
        )
        return {
          client,
          count: clientPayments.length,
          total: clientPayments.reduce((sum, p) => sum + p.value, 0),
        }
      })
      .filter((item) => item.count >= 3)
      .sort((a, b) => b.count - a.count)

    if (clientsWithPending.length > 0) {
      const topClient = clientsWithPending[0]
      alertsList.push({
        type: 'info',
        title: 'Clientes com Muitos Pagamentos Pendentes',
        description: `${topClient.client.name} tem ${topClient.count} pagamento(s) pendente(s)`,
        count: clientsWithPending.length,
        value: topClient.total,
      })
    }

    // Negative cash flow forecast (check next 3 months)
    const next3Months = Array.from({ length: 3 }, (_, i) => {
      const month = new Date()
      month.setMonth(month.getMonth() + i)
      return month
    })

    const negativeMonths = next3Months.filter((month) => {
      const monthStart = new Date(month.getFullYear(), month.getMonth(), 1)
      const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0)

      const monthRevenue = payments
        .filter(
          (p) =>
            (p.status === 'pending' || p.status === 'overdue') &&
            parseISO(p.dueDate) >= monthStart &&
            parseISO(p.dueDate) <= monthEnd,
        )
        .reduce((sum, p) => sum + p.value, 0)

      const monthExpenses = expenses
        .filter(
          (e) =>
            (e.status === 'pending' || e.status === 'overdue') &&
            ((e.dueDate &&
              parseISO(e.dueDate) >= monthStart &&
              parseISO(e.dueDate) <= monthEnd) ||
              (!e.dueDate &&
                parseISO(e.date) >= monthStart &&
                parseISO(e.date) <= monthEnd)),
        )
        .reduce((sum, e) => sum + e.value, 0)

      return monthRevenue - monthExpenses < 0
    })

    if (negativeMonths.length > 0) {
      alertsList.push({
        type: 'warning',
        title: 'Projeção de Caixa Negativa',
        description: `${negativeMonths.length} mês(es) com projeção de saldo negativo nos próximos 3 meses`,
        count: negativeMonths.length,
      })
    }

    return alertsList
  }, [payments, expenses, jobs, clients])

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
      case 'warning':
        return <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
      case 'info':
        return <TrendingDown className="h-5 w-5 text-blue-600 dark:text-blue-400" />
      default:
        return <AlertCircle className="h-5 w-5" />
    }
  }

  const getAlertBgColor = (type: string) => {
    switch (type) {
      case 'error':
        return 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800'
      case 'warning':
        return 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
      case 'info':
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
      default:
        return 'bg-muted'
    }
  }

  if (alerts.length === 0) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Alertas e Insights</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {alerts.map((alert, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg border ${getAlertBgColor(alert.type)}`}
            >
              <div className="flex items-start gap-3">
                {getAlertIcon(alert.type)}
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-medium text-sm">{alert.title}</h4>
                    {alert.value !== undefined && (
                      <Badge variant="outline" className="text-xs">
                        {formatCurrency(alert.value)}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {alert.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

