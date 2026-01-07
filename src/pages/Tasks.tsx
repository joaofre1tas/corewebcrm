import { useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import useCRMStore from '@/stores/useCRMStore'
import { Search, Repeat, CheckCircle2, Clock, Archive } from 'lucide-react'
import { format, parseISO, isBefore } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { AddTaskDialog } from '@/components/AddTaskDialog'
import { EditTaskDialog } from '@/components/EditTaskDialog'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { ArchivedTasksDialog } from '@/components/ArchivedTasksDialog'
import { useIsMobile } from '@/hooks/use-mobile'
import { Link } from 'react-router-dom'

export default function Tasks() {
  const { tasks, clients, deleteTask, updateTask } = useCRMStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [archivedDialogOpen, setArchivedDialogOpen] = useState(false)
  const isMobile = useIsMobile()

  const getClientName = (id: string) =>
    clients.find((c) => c.id === id)?.name || 'Cliente Desconhecido'

  const filteredTasks = tasks.filter(
    (task) =>
      task.status !== 'archived' &&
      (task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getClientName(task.clientId)
          .toLowerCase()
          .includes(searchTerm.toLowerCase())),
  )

  const handleDelete = async (id: string) => {
    try {
      await deleteTask(id)
      toast.success('Tarefa removida com sucesso.')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao remover tarefa.')
    }
  }

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'completed' ? 'pending' : 'completed'
      await updateTask(id, { status: newStatus })
      toast.success(
        newStatus === 'completed' ? 'Tarefa concluída!' : 'Tarefa reaberta.',
      )
    } catch (error) {
      console.error(error)
      toast.error('Erro ao atualizar status.')
    }
  }

  const handleArchive = async (id: string) => {
    try {
      await updateTask(id, { status: 'archived' })
      toast.success('Tarefa arquivada!')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao arquivar tarefa.')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 shadow-none hover:bg-emerald-100">
            Concluída
          </Badge>
        )
      case 'pending':
        return (
          <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 shadow-none hover:bg-amber-100">
            Pendente
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="shadow-none">
            {status}
          </Badge>
        )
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
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-light tracking-tight">Tarefas</h2>
          <p className="text-muted-foreground text-sm">
            Organize acompanhamentos e serviços recorrentes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="rounded-full"
            onClick={() => setArchivedDialogOpen(true)}
            title="Ver tarefas arquivadas"
          >
            <Archive className="h-4 w-4" />
          </Button>
          <AddTaskDialog
            trigger={
              <Button className="rounded-full bg-white text-black px-6 hover:bg-gray-100">
                + Nova Tarefa
              </Button>
            }
          />
        </div>
      </div>

      <Card className="border-none shadow-sm bg-white dark:bg-card overflow-hidden">
        <CardContent className="p-0">
          <div className="flex items-center p-4 border-b">
            <Search className="mr-2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar tarefas ou clientes..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="max-w-sm border-none shadow-none focus-visible:ring-0 bg-transparent pl-0 h-auto placeholder:text-muted-foreground"
            />
          </div>

          {isMobile ? (
            <div className="p-4 space-y-4">
              {filteredTasks.length === 0 ? (
                <div className="h-24 text-center text-muted-foreground flex items-center justify-center">
                  Nenhuma tarefa encontrada.
                </div>
              ) : (
                filteredTasks.map((task) => (
                  <Card key={task.id} className="hover:bg-muted/30 transition-colors">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className={cn(
                              'h-8 w-8 rounded-full shrink-0',
                              task.status === 'completed'
                                ? 'text-emerald-500 hover:text-emerald-600'
                                : 'text-muted-foreground hover:text-foreground',
                            )}
                            onClick={() => handleToggleStatus(task.id, task.status)}
                          >
                            {task.status === 'completed' ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : (
                              <div className="h-4 w-4 rounded-full border-2 border-current" />
                            )}
                          </Button>
                          <div className="flex-1 min-w-0">
                            <h3 className={cn(
                              "font-medium text-base",
                              task.status === 'completed' && 'line-through text-muted-foreground'
                            )}>
                              {task.title}
                            </h3>
                            {task.description && (
                              <p className="text-sm text-muted-foreground truncate">
                                {task.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleArchive(task.id)}
                            title="Arquivar tarefa"
                          >
                            <Archive className="h-4 w-4" />
                          </Button>
                          <EditTaskDialog task={task} />
                          <DeleteConfirmDialog
                            title="Excluir Tarefa"
                            description={`Tem certeza que deseja excluir ${task.title}?`}
                            onConfirm={() => handleDelete(task.id)}
                          />
                        </div>
                      </div>
                      
                      <div className="space-y-2 pt-2 border-t">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Cliente</span>
                          <Link
                            to={`/clientes/${task.clientId}`}
                            className="text-sm text-muted-foreground hover:text-primary hover:underline"
                          >
                            {getClientName(task.clientId)}
                          </Link>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Vencimento</span>
                          <div className="flex items-center gap-2 text-sm">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span className={cn(
                              task.status === 'completed' && 'line-through text-muted-foreground',
                              isBefore(parseISO(task.dueDate), new Date()) && task.status !== 'completed' && 'text-rose-600 font-medium'
                            )}>
                              {format(parseISO(task.dueDate), 'dd MMM, HH:mm', {
                                locale: ptBR,
                              })}
                            </span>
                          </div>
                        </div>
                        
                        {task.isRecurring && task.recurrenceInterval && task.recurrenceType && (
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">Recorrente</span>
                            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Repeat className="h-3.5 w-3.5" />
                              <span>{getRecurrenceLabel(task.recurrenceInterval, task.recurrenceType)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          ) : (
            <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-none">
                <TableHead className="w-[50px]"></TableHead>
                <TableHead className="pl-6">Título</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Recorrência</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right pr-6">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTasks.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-muted-foreground"
                  >
                    Nenhuma tarefa encontrada.
                  </TableCell>
                </TableRow>
              ) : (
                filteredTasks.map((task) => (
                  <TableRow
                    key={task.id}
                    className="hover:bg-muted/30 border-b border-muted/50 last:border-0 transition-colors"
                  >
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                          'h-8 w-8 rounded-full',
                          task.status === 'completed'
                            ? 'text-emerald-500 hover:text-emerald-600'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                        onClick={() => handleToggleStatus(task.id, task.status)}
                      >
                        {task.status === 'completed' ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <div className="h-4 w-4 rounded-full border-2 border-current" />
                        )}
                      </Button>
                    </TableCell>
                    <TableCell className="font-medium pl-6 py-4">
                      <div
                        className={cn(
                          task.status === 'completed' &&
                            'line-through text-muted-foreground',
                        )}
                      >
                        {task.title}
                      </div>
                      {task.description && (
                        <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                          {task.description}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {getClientName(task.clientId)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {format(parseISO(task.dueDate), 'dd MMM, HH:mm', {
                          locale: ptBR,
                        })}
                      </div>
                    </TableCell>
                    <TableCell>
                      {task.isRecurring &&
                      task.recurrenceInterval &&
                      task.recurrenceType ? (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-full w-fit">
                          <Repeat className="h-3 w-3" />
                          {getRecurrenceLabel(
                            task.recurrenceInterval,
                            task.recurrenceType,
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell>{getStatusBadge(task.status)}</TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleArchive(task.id)}
                          title="Arquivar tarefa"
                        >
                          <Archive className="h-4 w-4" />
                        </Button>
                        <EditTaskDialog task={task} />
                        <DeleteConfirmDialog
                          title="Excluir Tarefa"
                          description={`Tem certeza que deseja excluir "${task.title}"?`}
                          onConfirm={() => handleDelete(task.id)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>

      <ArchivedTasksDialog
        open={archivedDialogOpen}
        onOpenChange={setArchivedDialogOpen}
      />
    </div>
  )
}
