import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import useCRMStore from '@/stores/useCRMStore'
import { Task } from '@/types'
import { Archive, Clock, Repeat, X } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface ArchivedTasksDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ArchivedTasksDialog({
  open,
  onOpenChange,
}: ArchivedTasksDialogProps) {
  const { tasks, clients, updateTask } = useCRMStore()
  const [archivedTasks, setArchivedTasks] = useState<Task[]>([])

  useEffect(() => {
    if (open) {
      const archived = tasks.filter((task) => task.status === 'archived')
      setArchivedTasks(archived)
    }
  }, [open, tasks])

  const getClientName = (id: string) =>
    clients.find((c) => c.id === id)?.name || 'Cliente Desconhecido'

  const handleUnarchive = async (taskId: string) => {
    try {
      await updateTask(taskId, { status: 'pending' })
      toast.success('Tarefa desarquivada!')
      // Atualizar lista local
      setArchivedTasks((prev) =>
        prev.filter((task) => task.id !== taskId),
      )
    } catch (error) {
      console.error(error)
      toast.error('Erro ao desarquivar tarefa.')
    }
  }

  const getRecurrenceLabel = (interval: number, type: string) => {
    const typeLabels: Record<string, string> = {
      days: 'dia(s)',
      weeks: 'semana(s)',
      months: 'mês(es)',
    }
    return `A cada ${interval} ${typeLabels[type] || type}`
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5" />
            Tarefas Arquivadas
          </DialogTitle>
          <DialogDescription>
            {archivedTasks.length === 0
              ? 'Nenhuma tarefa arquivada.'
              : `${archivedTasks.length} tarefa(s) arquivada(s).`}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2">
          {archivedTasks.length === 0 ? (
            <div className="text-center py-12">
              <Archive className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">
                Nenhuma tarefa arquivada ainda.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {archivedTasks.map((task) => (
                <Card
                  key={task.id}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-medium text-base">
                            {task.title}
                          </h3>
                          <Badge
                            variant="outline"
                            className="bg-muted text-muted-foreground"
                          >
                            Arquivada
                          </Badge>
                        </div>
                        {task.description && (
                          <p className="text-sm text-muted-foreground mb-3">
                            {task.description}
                          </p>
                        )}

                        <div className="space-y-2 pt-2 border-t">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              Cliente
                            </span>
                            <Link
                              to={`/clientes/${task.clientId}`}
                              className="text-sm text-muted-foreground hover:text-primary hover:underline"
                            >
                              {getClientName(task.clientId)}
                            </Link>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              Vencimento
                            </span>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              <span>
                                {format(parseISO(task.dueDate), 'dd MMM, HH:mm', {
                                  locale: ptBR,
                                })}
                              </span>
                            </div>
                          </div>

                          {task.isRecurring &&
                            task.recurrenceInterval &&
                            task.recurrenceType && (
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-muted-foreground">
                                  Recorrente
                                </span>
                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                  <Repeat className="h-3.5 w-3.5" />
                                  <span>
                                    {getRecurrenceLabel(
                                      task.recurrenceInterval,
                                      task.recurrenceType,
                                    )}
                                  </span>
                                </div>
                              </div>
                            )}
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleUnarchive(task.id)}
                        className="shrink-0"
                      >
                        <X className="h-4 w-4 mr-2" />
                        Desarquivar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

