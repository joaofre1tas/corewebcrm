import { useEffect } from 'react'
import useCRMStore from '@/stores/useCRMStore'
import { ActivityTimeline } from '@/components/ActivityTimeline'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2, Filter } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useState, useMemo } from 'react'
import { ActivityType, ActivityEntityType } from '@/types'

const activityTypeLabels: Record<ActivityType, string> = {
  client_created: 'Cliente criado',
  client_updated: 'Cliente atualizado',
  client_deleted: 'Cliente excluído',
  client_synced_asaas: 'Cliente sincronizado com Asaas',
  payment_created: 'Pagamento criado',
  payment_updated: 'Pagamento atualizado',
  payment_deleted: 'Pagamento excluído',
  payment_status_changed: 'Status de pagamento alterado',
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
  expense_status_changed: 'Status de despesa alterado',
}

export default function Activities() {
  const { activities, loading, fetchActivities } = useCRMStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<ActivityType | 'all'>('all')
  const [entityFilter, setEntityFilter] = useState<ActivityEntityType | 'all'>('all')

  useEffect(() => {
    fetchActivities()
  }, [fetchActivities])

  const filteredActivities = useMemo(() => {
    return activities.filter((activity) => {
      const matchesSearch =
        searchQuery === '' ||
        activity.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        activity.type.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesType = typeFilter === 'all' || activity.type === typeFilter
      const matchesEntity = entityFilter === 'all' || activity.entityType === entityFilter

      return matchesSearch && matchesType && matchesEntity
    })
  }, [activities, searchQuery, typeFilter, entityFilter])

  const activityTypes: ActivityType[] = [
    'client_created',
    'client_updated',
    'client_deleted',
    'client_synced_asaas',
    'payment_created',
    'payment_updated',
    'payment_deleted',
    'payment_status_changed',
    'job_created',
    'job_updated',
    'job_deleted',
    'task_created',
    'task_updated',
    'task_deleted',
    'task_completed',
    'expense_created',
    'expense_updated',
    'expense_deleted',
    'expense_status_changed',
  ]

  const entityTypes: ActivityEntityType[] = ['client', 'payment', 'job', 'task', 'expense']

  if (loading && activities.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-light tracking-tight">
            Atividades
          </h1>
          <p className="text-muted-foreground mt-1">
            Timeline de todas as ações realizadas no sistema
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Buscar</label>
              <Input
                placeholder="Buscar por descrição ou tipo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Tipo de Atividade</label>
              <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value as ActivityType | 'all')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os tipos</SelectItem>
                  {activityTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {activityTypeLabels[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Área</label>
              <Select value={entityFilter} onValueChange={(value) => setEntityFilter(value as ActivityEntityType | 'all')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as áreas</SelectItem>
                  {entityTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type === 'client' && 'Clientes'}
                      {type === 'payment' && 'Pagamentos'}
                      {type === 'job' && 'Projetos'}
                      {type === 'task' && 'Tarefas'}
                      {type === 'expense' && 'Despesas'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Timeline ({filteredActivities.length} {filteredActivities.length === 1 ? 'atividade' : 'atividades'})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityTimeline activities={filteredActivities} />
        </CardContent>
      </Card>
    </div>
  )
}

