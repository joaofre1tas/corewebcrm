import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowUpRight, Calendar } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { cn, getJobFinalValue } from '@/lib/utils'
import { Job } from '@/types'

interface ClientHistoryTableProps {
  jobs: Job[]
}

export function ClientHistoryTable({ jobs }: ClientHistoryTableProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Em Andamento':
        return 'bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/50 dark:text-blue-300'
      case 'Entregue':
        return 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300'
      case 'Cancelado':
        return 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-900/50 dark:text-rose-300'
      default:
        return 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
    }
  }

  return (
    <Card className="border-none shadow-sm bg-white dark:bg-zinc-900 overflow-hidden rounded-[32px]">
      <CardHeader className="px-8 pt-8 pb-6">
        <CardTitle className="text-2xl font-medium tracking-tight">
          Histórico de Serviços
        </CardTitle>
        <CardDescription className="text-zinc-500">
          Lista completa de todos os trabalhos realizados.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow className="hover:bg-transparent border-none">
              <TableHead className="pl-8 font-semibold text-muted-foreground">
                Título
              </TableHead>
              <TableHead className="font-semibold text-muted-foreground">
                Tipo
              </TableHead>
              <TableHead className="font-semibold text-muted-foreground">
                Início
              </TableHead>
              <TableHead className="font-semibold text-muted-foreground">
                Entrega
              </TableHead>
              <TableHead className="font-semibold text-muted-foreground">
                Valor
              </TableHead>
              <TableHead className="font-semibold text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="text-right pr-8 font-semibold text-muted-foreground">
                Detalhes
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-32 text-center text-muted-foreground"
                >
                  Nenhum histórico de serviços encontrado.
                </TableCell>
              </TableRow>
            ) : (
              jobs.map((job) => (
                <TableRow
                  key={job.id}
                  className="hover:bg-muted/30 border-b border-muted/50 last:border-0 transition-colors"
                >
                  <TableCell className="font-medium pl-8 text-foreground">
                    {job.title}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="rounded-full px-3 py-0.5 font-normal bg-background"
                    >
                      {job.type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      {job.startDate
                        ? format(parseISO(job.startDate), 'dd/MM/yyyy')
                        : '-'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground">
                      {job.deliveryDate
                        ? format(parseISO(job.deliveryDate), 'dd/MM/yyyy')
                        : '-'}
                    </span>
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {getJobFinalValue(job).toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={cn(
                        'shadow-none rounded-full px-2.5 py-0.5 font-medium border-none',
                        getStatusColor(job.status),
                      )}
                    >
                      {job.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right pr-8">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full hover:bg-muted"
                      asChild={!!job.contractLink}
                    >
                      {job.contractLink ? (
                        <a
                          href={job.contractLink}
                          target="_blank"
                          rel="noreferrer"
                          title="Ver Contrato"
                        >
                          <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                        </a>
                      ) : (
                        <span title="Sem detalhes">
                          <ArrowUpRight className="h-4 w-4 text-muted-foreground/30" />
                        </span>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
