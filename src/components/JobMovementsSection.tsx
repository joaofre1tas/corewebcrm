import { useMemo, useState } from 'react'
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
import useCRMStore from '@/stores/useCRMStore'
import { format, parseISO, isValid } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Receipt } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface JobMovementsSectionProps {
  jobId: string
}

type MovementType = 'all' | 'payments' | 'expenses'

export function JobMovementsSection({ jobId }: JobMovementsSectionProps) {
  const { getJobExpenses, expenses } = useCRMStore()
  const navigate = useNavigate()
  const [filterType, setFilterType] = useState<MovementType>('all')

  // Only show expenses that are linked to this job
  // Payments don't have jobId, so we only show expenses
  const jobExpenses = useMemo(() => {
    return expenses.filter((e) => e.jobId === jobId)
  }, [expenses, jobId])

  const movements = useMemo(() => {
    // Only show expenses linked to this job
    const allMovements = jobExpenses.map((e) => ({
      id: e.id,
      type: 'expense' as const,
      value: -e.value, // Negative for expenses
      date: e.paymentDate || e.dueDate || e.date,
      status: e.status,
      description: e.name,
      clientId: null,
    }))

    // Filter by type (though we only have expenses now)
    if (filterType === 'payments') {
      return [] // No payments linked to jobs
    }
    if (filterType === 'expenses') {
      return allMovements
    }

    // Sort by date (most recent first)
    return allMovements.sort((a, b) => {
      const dateA = a.date ? parseISO(a.date) : new Date(0)
      const dateB = b.date ? parseISO(b.date) : new Date(0)
      return dateB.getTime() - dateA.getTime()
    })
  }, [jobExpenses, filterType])

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  const getStatusColor = (status: string, type: 'payment' | 'expense') => {
    if (type === 'payment') {
      switch (status) {
        case 'paid':
          return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
        case 'pending':
          return 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300'
        case 'overdue':
          return 'bg-red-50 text-red-700 dark:bg-red-900 dark:text-red-300'
        default:
          return 'bg-gray-50 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
      }
    } else {
      switch (status) {
        case 'paid':
          return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
        case 'pending':
          return 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300'
        case 'overdue':
          return 'bg-red-50 text-red-700 dark:bg-red-900 dark:text-red-300'
        default:
          return 'bg-gray-50 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
      }
    }
  }

  const getStatusLabel = (status: string, type: 'payment' | 'expense') => {
    if (type === 'payment') {
      switch (status) {
        case 'paid':
          return 'Pago'
        case 'pending':
          return 'Pendente'
        case 'overdue':
          return 'Vencido'
        case 'canceled':
          return 'Cancelado'
        default:
          return status
      }
    } else {
      switch (status) {
        case 'paid':
          return 'Paga'
        case 'pending':
          return 'Pendente'
        case 'overdue':
          return 'Vencida'
        default:
          return status
      }
    }
  }

  const handleRowClick = (movement: typeof movements[0]) => {
    if (movement.type === 'expense') {
      navigate('/despesas')
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex items-center gap-2">
        <Select value={filterType} onValueChange={(value) => setFilterType(value as MovementType)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="payments">Pagamentos</SelectItem>
            <SelectItem value="expenses">Despesas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {movements.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            Nenhuma movimentação encontrada
          </p>
        </div>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((movement) => (
                <TableRow
                  key={`${movement.type}-${movement.id}`}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleRowClick(movement)}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-red-500" />
                      <span className="text-sm">Despesa</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">{movement.description}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-medium text-red-600">
                      {formatCurrency(Math.abs(movement.value))}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">
                      {movement.date && isValid(parseISO(movement.date))
                        ? format(parseISO(movement.date), 'dd/MM/yyyy', { locale: ptBR })
                        : '-'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={cn(
                        'text-xs',
                        getStatusColor(movement.status, 'expense'),
                      )}
                    >
                      {getStatusLabel(movement.status, 'expense')}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

