import { useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { ArrowUpRight, DollarSign, AlertCircle, Clock } from 'lucide-react'
import { Payment, Job } from '@/types'

interface FinanceSummaryCardsProps {
  payments: Payment[]
  jobs?: Job[]
}

export function FinanceSummaryCards({
  payments,
  jobs = [],
}: FinanceSummaryCardsProps) {
  const stats = useMemo(() => {
    const totalReceived = payments
      .filter((p) => p.status === 'paid')
      .reduce((acc, curr) => acc + curr.value, 0)

    const totalToReceive = payments
      .filter((p) => p.status === 'pending')
      .reduce((acc, curr) => acc + curr.value, 0)

    const totalOverdue = payments
      .filter((p) => p.status === 'overdue')
      .reduce((acc, curr) => acc + curr.value, 0)

    // Calculate net profit (deduct 6% for jobs requiring NF)
    const totalReceivedWithNF = payments
      .filter((p) => p.status === 'paid')
      .reduce((acc, payment) => {
        // Find related job by description or client
        const relatedJob = jobs.find(
          (job) =>
            job.clientId === payment.clientId &&
            (payment.description?.includes(job.title) ||
              job.title.includes(payment.description || '')),
        )

        if (relatedJob?.requiresNf) {
          // Deduct 6% for NF
          return acc + payment.value * 0.94
        }
        return acc + payment.value
      }, 0)

    return {
      totalReceived,
      totalToReceive,
      totalOverdue,
      netProfit: totalReceivedWithNF,
    }
  }, [payments, jobs])

  const formatMoney = (val: number) =>
    val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Total Received */}
      <Card className="bg-[#1A1A1A] text-white border-none shadow-xl relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
        <CardContent className="p-8 flex flex-col justify-between h-[220px]">
          <div className="flex justify-between items-start">
            <p className="text-sm text-zinc-400 font-medium">Total Recebido</p>
            <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center">
              <DollarSign className="h-4 w-4 text-emerald-400" />
            </div>
          </div>
          <div>
            <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-2">
              {formatMoney(stats.totalReceived)}
            </h2>
            {stats.netProfit !== stats.totalReceived && (
              <p className="text-xs text-zinc-500 mb-1">
                Lucro Real: {formatMoney(stats.netProfit)} (deduzido 6% NF)
              </p>
            )}
            <p className="text-xs text-zinc-500">
              Valor total compensado via Asaas.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Total To Receive */}
      <Card className="bg-white dark:bg-card border-none shadow-sm hover:shadow-md transition-all duration-300">
        <CardContent className="p-8 flex flex-col justify-between h-[220px]">
          <div className="flex justify-between items-start">
            <p className="text-sm text-muted-foreground font-medium">
              A Receber
            </p>
            <div className="h-8 w-8 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
              <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <div>
            <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-2">
              {formatMoney(stats.totalToReceive)}
            </h2>
            <p className="text-xs text-muted-foreground">
              Previsão de pagamentos pendentes.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Overdue Payments */}
      <Card className="bg-white dark:bg-card border-none shadow-sm hover:shadow-md transition-all duration-300">
        <CardContent className="p-8 flex flex-col justify-between h-[220px]">
          <div className="flex justify-between items-start">
            <p className="text-sm text-muted-foreground font-medium">
              Em Atraso
            </p>
            <div className="h-8 w-8 rounded-full bg-rose-100 dark:bg-rose-900/20 flex items-center justify-center">
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
          </div>
          <div>
            <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-2 text-rose-600 dark:text-rose-400">
              {formatMoney(stats.totalOverdue)}
            </h2>
            <p className="text-xs text-muted-foreground">
              Total de cobranças vencidas.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
