import { useMemo, useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import useCRMStore from '@/stores/useCRMStore'
import { Briefcase, ArrowUpRight, CheckCircle2, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn, getJobFinalValue } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { FinanceSummaryCards } from '@/components/FinanceSummaryCards'
import { FinancialAlerts } from '@/components/FinancialAlerts'
import { useAuth } from '@/components/AuthProvider'
import { supabase } from '@/lib/supabase/client'
import { format, parseISO, isToday, isBefore, startOfDay, addDays, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'
import { ActivityTimeline } from '@/components/ActivityTimeline'

export default function Index() {
  const { jobs, payments, tasks, clients, activities, expenses, updateTask } = useCRMStore()
  const { user } = useAuth()
  const [userName, setUserName] = useState<string>('')

  // Fetch user name
  useEffect(() => {
    if (user) {
      const fetchUserName = async () => {
        try {
          const { data } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', user.id)
            .single()
          
          if (data?.full_name) {
            setUserName(data.full_name.split(' ')[0]) // Get first name only
          }
        } catch (error) {
          console.error('Error fetching user name:', error)
        }
      }
      fetchUserName()
    }
  }, [user])

  // Get greeting based on time
  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Bom dia'
    if (hour < 18) return 'Boa tarde'
    return 'Boa noite'
  }

  // Today's date formatted
  const todayFormatted = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })
  const capitalizedDate = todayFormatted.charAt(0).toUpperCase() + todayFormatted.slice(1)

  // Tasks due today or overdue
  const todayTasks = useMemo(() => {
    const today = startOfDay(new Date())
    return tasks
      .filter((task) => {
        if (task.status === 'completed') return false
        const dueDate = startOfDay(parseISO(task.dueDate))
        return isToday(dueDate) || isBefore(dueDate, today)
      })
      .sort((a, b) => parseISO(a.dueDate).getTime() - parseISO(b.dueDate).getTime())
      .slice(0, 5)
  }, [tasks])

  // Upcoming payments (next 7 days)
  const upcomingPayments = useMemo(() => {
    const today = startOfDay(new Date())
    const nextWeek = addDays(today, 7)
    
    return payments
      .filter((payment) => {
        if (payment.status !== 'pending') return false
        const dueDate = startOfDay(parseISO(payment.dueDate))
        return dueDate >= today && dueDate <= nextWeek
      })
      .sort((a, b) => parseISO(a.dueDate).getTime() - parseISO(b.dueDate).getTime())
      .slice(0, 5)
  }, [payments])

  // Recent activities (last 10)
  const recentActivities = useMemo(() => {
    return activities.slice(0, 10)
  }, [activities])

  // Count today's tasks and payments
  const todayTasksCount = todayTasks.length
  const todayPaymentsCount = payments.filter((p) => {
    if (p.status !== 'pending') return false
    return isToday(parseISO(p.dueDate))
  }).length

  // Get client name helper
  const getClientName = (clientId: string) => {
    return clients.find((c) => c.id === clientId)?.name || 'Cliente Desconhecido'
  }

  // Handle task completion toggle
  const handleTaskToggle = async (taskId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'completed' ? 'pending' : 'completed'
      await updateTask(taskId, { status: newStatus })
      toast.success(
        newStatus === 'completed' ? 'Tarefa concluída!' : 'Tarefa reaberta.',
      )
    } catch (error) {
      console.error(error)
      toast.error('Erro ao atualizar tarefa.')
    }
  }

  // Project Status Distribution (All Active Jobs)
  const projectStatusData = useMemo(() => {
    const counts = {
      'Em Andamento': 0,
      Entregue: 0,
      Cancelado: 0,
    }
    const values = {
      'Em Andamento': 0,
      Entregue: 0,
      Cancelado: 0,
    }

    jobs.forEach((job) => {
      if (counts[job.status] !== undefined) {
        counts[job.status]++
        values[job.status] += getJobFinalValue(job)
      }
    })

    return [
      {
        status: 'Em Andamento',
        count: counts['Em Andamento'],
        value: values['Em Andamento'],
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
      },
      {
        status: 'Entregue',
        count: counts['Entregue'],
        value: values['Entregue'],
        color:
          'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300',
      },
      {
        status: 'Cancelado',
        count: counts['Cancelado'],
        value: values['Cancelado'],
        color: 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300',
      },
    ]
  }, [jobs])

  return (
    <div className="space-y-8 pb-10">
      {/* Header Section with Greeting */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-normal tracking-tight mb-2 text-foreground">
              {getGreeting()}{userName ? `, ${userName}` : ''}!
            </h1>
            <p className="text-sm text-muted-foreground">
              {capitalizedDate}
            </p>
          </div>
        </div>
        {/* Quick Summary Card */}
        {(todayTasksCount > 0 || todayPaymentsCount > 0) && (
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
            <CardContent className="p-4">
              <p className="text-base font-medium text-foreground">
                Você tem {todayTasksCount > 0 && `${todayTasksCount} tarefa${todayTasksCount > 1 ? 's' : ''}`}
                {todayTasksCount > 0 && todayPaymentsCount > 0 && ' e '}
                {todayPaymentsCount > 0 && `${todayPaymentsCount} pagamento${todayPaymentsCount > 1 ? 's' : ''} para receber hoje`}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Metrics Cards */}
      <FinanceSummaryCards payments={payments} jobs={jobs} />

      {/* Alerts Section */}
      <FinancialAlerts
        payments={payments}
        expenses={expenses}
        jobs={jobs}
        clients={clients}
      />

      {/* Two Column Grid: Tasks & Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Tasks */}
        <Card className="bg-white dark:bg-card border-none shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-medium">Tarefas do Dia</CardTitle>
              <Link to="/tarefas">
                <Button variant="ghost" size="sm" className="text-xs">
                  Ver todas
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {todayTasks.length > 0 ? (
                todayTasks.map((task) => {
                  const isOverdue = isBefore(parseISO(task.dueDate), startOfDay(new Date()))
                  return (
                    <div
                      key={task.id}
                      className={cn(
                        'flex items-center gap-3 p-3 rounded-lg border border-dashed hover:border-solid transition-all',
                        isOverdue
                          ? 'border-rose-200 bg-rose-50/50 dark:bg-rose-900/10 dark:border-rose-800'
                          : 'border-gray-200 bg-[#FAFAFA] dark:bg-card dark:border-gray-800',
                      )}
                    >
                      <button
                        onClick={() => handleTaskToggle(task.id, task.status)}
                        className={cn(
                          'flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
                          task.status === 'completed'
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-gray-300 dark:border-gray-600 hover:border-emerald-500',
                        )}
                      >
                        {task.status === 'completed' && (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p
                          className={cn(
                            'text-sm font-medium truncate',
                            task.status === 'completed' && 'line-through text-muted-foreground',
                          )}
                        >
                          {task.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {getClientName(task.clientId)}
                        </p>
                      </div>
                      {isOverdue && (
                        <Badge variant="outline" className="text-xs bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800">
                          Atrasado
                        </Badge>
                      )}
                    </div>
                  )
                })
              ) : (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  Nenhuma tarefa para hoje. Ótimo trabalho! 🎉
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Payments */}
        <Card className="bg-white dark:bg-card border-none shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-medium">Próximos Pagamentos (À Receber)</CardTitle>
              <Link to="/dashboard">
                <Button variant="ghost" size="sm" className="text-xs">
                  Ver todos
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {upcomingPayments.length > 0 ? (
                upcomingPayments.map((payment) => {
                  const dueDate = parseISO(payment.dueDate)
                  const daysUntilDue = differenceInDays(dueDate, new Date())
                  
                  return (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-dashed border-gray-200 hover:border-solid hover:border-gray-300 transition-all bg-[#FAFAFA] dark:bg-card dark:border-gray-800"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {payment.description || 'Pagamento'}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-xs text-muted-foreground">
                            {getClientName(payment.clientId)}
                          </p>
                          <span className="text-xs text-muted-foreground">•</span>
                          <p className="text-xs text-muted-foreground">
                            {format(dueDate, "d 'de' MMM", { locale: ptBR })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <p className="text-sm font-semibold">
                          {payment.value.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                        </p>
                        {daysUntilDue === 0 && (
                          <Badge variant="outline" className="text-xs bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800">
                            Para receber hoje
                          </Badge>
                        )}
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  Nenhum pagamento nos próximos 7 dias
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Two Column Grid: Activities & Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <Card className="bg-white dark:bg-card border-none shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-medium">Atividades Recentes</CardTitle>
              <Link to="/atividades">
                <Button variant="ghost" size="sm" className="text-xs">
                  Ver todas
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {recentActivities.length > 0 ? (
              <div className="space-y-4">
                <ActivityTimeline activities={recentActivities} />
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground text-sm">
                Nenhuma atividade recente
              </div>
            )}
          </CardContent>
        </Card>

        {/* Project Status List */}
        <Card className="bg-white dark:bg-card border-none shadow-sm">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="text-xl font-medium">Status dos Projetos</CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full bg-muted"
                  asChild
                >
                  <Link to="/projetos">
                    <Briefcase className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              {projectStatusData.map((statusItem) => (
                <div
                  key={statusItem.status}
                  className="flex items-center justify-between p-4 rounded-xl border border-dashed hover:border-solid hover:border-gray-300 transition-all bg-[#FAFAFA] dark:bg-card"
                >
                  <div className="flex items-center gap-4">
                    <Badge
                      className={cn(
                        'h-10 w-10 rounded-full flex items-center justify-center text-lg p-0 shadow-none',
                        statusItem.color,
                      )}
                    >
                      {statusItem.count}
                    </Badge>
                    <div>
                      <p className="font-medium text-sm">{statusItem.status}</p>
                      <p className="text-xs text-muted-foreground">
                        {statusItem.value.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                </div>
              ))}
              {projectStatusData.every((i) => i.count === 0) && (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  Nenhum projeto encontrado.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
