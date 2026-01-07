import { Activity, ActivityType } from '@/types'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  UserPlus,
  UserMinus,
  Edit,
  DollarSign,
  Trash2,
  FileText,
  CheckCircle2,
  XCircle,
  Receipt,
  Calendar,
  Link as LinkIcon,
  CreditCard,
  Wallet,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

const activityTypeLabels: Record<ActivityType, string> = {
  client_created: 'Cliente criado',
  client_updated: 'Cliente atualizado',
  client_deleted: 'Cliente excluído',
  client_synced_asaas: 'Sincronizado Asaas',
  payment_created: 'Pagamento criado',
  payment_updated: 'Pagamento atualizado',
  payment_deleted: 'Pagamento excluído',
  payment_status_changed: 'Status alterado',
  job_created: 'Projeto criado',
  job_updated: 'Projeto atualizado',
  job_deleted: 'Projeto excluído',
  task_created: 'Tarefa criada',
  task_updated: 'Tarefa atualizada',
  task_deleted: 'Tarefa excluída',
  task_completed: 'Tarefa concluída',
  expense_created: 'Despesa criada',
  expense_updated: 'Despesa atualizada',
  expense_deleted: 'Despesa excluída',
  expense_status_changed: 'Status alterado',
}

const statusLabels: Record<string, string> = {
  pending: 'Pendente',
  paid: 'Pago',
  overdue: 'Atrasado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
  confirmed: 'Confirmado',
  received: 'Recebido',
  received_in_cash: 'Recebido em dinheiro',
  awaiting_risk_analysis: 'Aguardando análise',
  // Expense statuses
  scheduled: 'Agendado',
}

interface ActivityTimelineProps {
  activities: Activity[]
}

const getActivityIcon = (type: Activity['type']) => {
  const iconClass = 'h-4 w-4'
  
  switch (type) {
    case 'client_created':
      return <UserPlus className={iconClass} />
    case 'client_updated':
      return <Edit className={iconClass} />
    case 'client_deleted':
      return <UserMinus className={iconClass} />
    case 'client_synced_asaas':
      return <LinkIcon className={iconClass} />
    case 'payment_created':
      return <DollarSign className={iconClass} />
    case 'payment_updated':
      return <Edit className={iconClass} />
    case 'payment_deleted':
      return <Trash2 className={iconClass} />
    case 'payment_status_changed':
      return <CreditCard className={iconClass} />
    case 'job_created':
      return <FileText className={iconClass} />
    case 'job_updated':
      return <Edit className={iconClass} />
    case 'job_deleted':
      return <Trash2 className={iconClass} />
    case 'task_created':
      return <Calendar className={iconClass} />
    case 'task_updated':
      return <Edit className={iconClass} />
    case 'task_deleted':
      return <Trash2 className={iconClass} />
    case 'task_completed':
      return <CheckCircle2 className={iconClass} />
    case 'expense_created':
      return <Receipt className={iconClass} />
    case 'expense_updated':
      return <Edit className={iconClass} />
    case 'expense_deleted':
      return <Trash2 className={iconClass} />
    case 'expense_status_changed':
      return <Wallet className={iconClass} />
    default:
      return <FileText className={iconClass} />
  }
}

const getActivityColor = (type: Activity['type']) => {
  switch (type) {
    case 'client_created':
    case 'payment_created':
    case 'job_created':
    case 'task_created':
    case 'expense_created':
      return 'bg-green-500'
    case 'client_updated':
    case 'payment_updated':
    case 'job_updated':
    case 'task_updated':
    case 'expense_updated':
      return 'bg-blue-500'
    case 'client_deleted':
    case 'payment_deleted':
    case 'job_deleted':
    case 'task_deleted':
    case 'expense_deleted':
      return 'bg-red-500'
    case 'task_completed':
      return 'bg-purple-500'
    case 'payment_status_changed':
    case 'expense_status_changed':
      return 'bg-yellow-500'
    case 'client_synced_asaas':
      return 'bg-indigo-500'
    default:
      return 'bg-gray-500'
  }
}

const getActivityBadgeVariant = (type: Activity['type']) => {
  if (type.includes('created')) return 'default'
  if (type.includes('updated')) return 'secondary'
  if (type.includes('deleted')) return 'destructive'
  if (type.includes('completed')) return 'outline'
  return 'secondary'
}

export function ActivityTimeline({ activities }: ActivityTimelineProps) {
  if (activities.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Nenhuma atividade registrada ainda.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {activities.map((activity, index) => {
        const isLast = index === activities.length - 1
        const date = new Date(activity.createdAt)
        const timeAgo = formatDistanceToNow(date, { addSuffix: true, locale: ptBR })

        return (
          <div key={activity.id} className="relative flex gap-4">
            {/* Timeline line */}
            {!isLast && (
              <div className="absolute left-5 top-12 bottom-0 w-0.5 bg-border" />
            )}

            {/* Icon */}
            <div
              className={cn(
                'relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 border-background',
                getActivityColor(activity.type),
              )}
            >
              <div className="text-white">
                {getActivityIcon(activity.type)}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 space-y-1 pb-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium">{activity.description}</p>
                    <Badge variant={getActivityBadgeVariant(activity.type)} className="text-xs">
                      {activityTypeLabels[activity.type] || activity.type.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                    <div className="mt-2 text-xs text-muted-foreground space-y-1">
                      {activity.metadata.value && (
                        <p>
                          <span className="font-medium">Valor:</span>{' '}
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(activity.metadata.value)}
                        </p>
                      )}
                      {activity.metadata.status && (
                        <p>
                          <span className="font-medium">Status:</span> {statusLabels[activity.metadata.status] || activity.metadata.status}
                        </p>
                      )}
                      {activity.metadata.name && (
                        <p>
                          <span className="font-medium">Nome:</span> {activity.metadata.name}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground whitespace-nowrap">{timeAgo}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

