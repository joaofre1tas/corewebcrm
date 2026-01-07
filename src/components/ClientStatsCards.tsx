import { Card, CardContent } from '@/components/ui/card'
import { DollarSign, Briefcase, ArrowUpRight } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Job } from '@/types'

interface ClientStatsCardsProps {
  totalPaid: number
  activeServices: number
  lastDelivery: Job | null
}

export function ClientStatsCards({
  totalPaid,
  activeServices,
  lastDelivery,
}: ClientStatsCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Total Investido Card */}
      <Card className="bg-[#1A1A1A] text-white border-none shadow-xl relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
        <CardContent className="p-8 flex flex-col justify-between h-[220px]">
          <div className="flex justify-between items-start">
            <p className="text-sm text-zinc-400 font-medium">Total Investido</p>
            <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center">
              <DollarSign className="h-4 w-4 text-emerald-400" />
            </div>
          </div>
          <div>
            <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-2">
              {totalPaid.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </h2>
            <p className="text-xs text-zinc-500">
              Soma de todos os contratos
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Projetos Ativos Card */}
      <Card className="bg-white dark:bg-card border-none shadow-sm hover:shadow-md transition-all duration-300">
        <CardContent className="p-8 flex flex-col justify-between h-[220px]">
          <div className="flex justify-between items-start">
            <p className="text-sm text-muted-foreground font-medium">
              Projetos Ativos
            </p>
            <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
              <Briefcase className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div>
            <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-2">
              {activeServices}
            </h2>
            <p className="text-xs text-muted-foreground">
              Serviços em andamento
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Última Entrega Card */}
      <Card className="bg-white dark:bg-card border-none shadow-sm hover:shadow-md transition-all duration-300">
        <CardContent className="p-8 flex flex-col justify-between h-[220px]">
          <div className="flex justify-between items-start">
            <p className="text-sm text-muted-foreground font-medium">
              Última Entrega
            </p>
            <div className="h-8 w-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <ArrowUpRight className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
            </div>
          </div>
          <div className="overflow-hidden">
            <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-2 truncate">
              {lastDelivery && lastDelivery.deliveryDate
                ? format(parseISO(lastDelivery.deliveryDate), 'dd/MM/yyyy')
                : '-'}
            </h2>
            <p className="text-xs text-muted-foreground truncate">
              {lastDelivery?.title || 'Nenhum projeto entregue'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
