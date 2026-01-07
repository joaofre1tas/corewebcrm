import { useParams, Link, useNavigate } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import useCRMStore from '@/stores/useCRMStore'
import {
  Instagram,
  Globe,
  HardDrive,
  FileText,
  Image as ImageIcon,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react'
import { format, parseISO, isValid, isBefore, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { EditClientDialog } from '@/components/EditClientDialog'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { EditJobDialog } from '@/components/EditJobDialog'
import { AddJobDialog } from '@/components/AddJobDialog'
import { PaymentsTable } from '@/components/PaymentsTable'
import { AddTaskDialog } from '@/components/AddTaskDialog'
import { EditTaskDialog } from '@/components/EditTaskDialog'
import { ClientStatsCards } from '@/components/ClientStatsCards'
import { toast } from 'sonner'
import { cn, extractWhatsAppNumbers, getJobFinalValue } from '@/lib/utils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DateRangePicker } from '@/components/DateRangePicker'
import { Eye, Trash2 } from 'lucide-react'
import { Job } from '@/types'

function ProjectsTableWithFilters({ 
  jobs, 
  onDeleteJob 
}: { 
  jobs: Job[]
  onDeleteJob: (jobId: string) => void
}) {
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date }>({})

  const filteredJobs = useMemo(() => {
    let filtered = [...jobs]

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter((job) => job.status === statusFilter)
    }

    // Filter by date range
    if (dateRange.from || dateRange.to) {
      filtered = filtered.filter((job) => {
        if (!job.startDate) return false
        const jobDate = parseISO(job.startDate)
        if (!isValid(jobDate)) return false

        if (dateRange.from && jobDate < dateRange.from) return false
        if (dateRange.to && jobDate > dateRange.to) return false
        return true
      })
    }

    // Sort by start date (most recent first)
    return filtered.sort((a, b) => {
      const dateA = a.startDate ? parseISO(a.startDate) : undefined
      const dateB = b.startDate ? parseISO(b.startDate) : undefined
      const timeA = dateA && isValid(dateA) ? dateA.getTime() : 0
      const timeB = dateB && isValid(dateB) ? dateB.getTime() : 0
      return timeB - timeA
    })
  }, [jobs, statusFilter, dateRange])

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
      <Card className="border-none shadow-sm bg-white dark:bg-card overflow-hidden rounded-[32px]">
      <CardHeader className="px-4 md:px-6 lg:px-8 pt-6 pb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Filtrar por Status</label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Todos os status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="Em Andamento">Em Andamento</SelectItem>
                <SelectItem value="Entregue">Entregue</SelectItem>
                <SelectItem value="Cancelado">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Filtrar por Data</label>
            <DateRangePicker
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
              placeholder="Selecione o período"
            />
          </div>
        </div>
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
                Ações
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredJobs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-32 text-center text-muted-foreground"
                >
                  Nenhum projeto encontrado.
                </TableCell>
              </TableRow>
            ) : (
              filteredJobs.map((job) => (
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
                    <span className="text-sm text-muted-foreground">
                      {job.startDate
                        ? format(parseISO(job.startDate), 'dd/MM/yyyy')
                        : '-'}
                    </span>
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
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full hover:bg-muted"
                        asChild
                      >
                        <Link to={`/projetos/${job.id}`}>
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        </Link>
                      </Button>
                      <DeleteConfirmDialog
                        title="Excluir Projeto"
                        description={`Tem certeza que deseja excluir "${job.title}"?`}
                        onConfirm={() => onDeleteJob(job.id)}
                      />
                    </div>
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

export default function ClientDetail() {
  const { id } = useParams<{ id: string }>()
  const {
    getClientById,
    getClientJobs,
    getClientPayments,
    tasks,
    deleteClient,
    deleteJob,
    getJobPayments,
    deleteTask,
    updateTask,
  } = useCRMStore()
  const navigate = useNavigate()

  const client = id ? getClientById(id) : undefined
  const allJobs = id ? getClientJobs(id) : []
  const jobs = useMemo(() => {
    return [...allJobs].sort((a, b) => {
      const dateA = a.startDate ? parseISO(a.startDate) : undefined
      const dateB = b.startDate ? parseISO(b.startDate) : undefined
      const timeA = dateA && isValid(dateA) ? dateA.getTime() : 0
      const timeB = dateB && isValid(dateB) ? dateB.getTime() : 0
      return timeB - timeA
    })
  }, [allJobs])
  const payments = id ? getClientPayments(id) : []
  const clientTasks = useMemo(
    () => (id ? tasks.filter((task) => task.clientId === id) : []),
    [tasks, id],
  )

  // Calculate stats for the client
  const stats = useMemo(() => {
    const totalPaid = jobs.reduce((acc, job) => acc + getJobFinalValue(job), 0)
    const activeServices = jobs.filter(
      (job) => job.status === 'Em Andamento',
    ).length
    const deliveredJobs = jobs
      .filter(
        (job) =>
          (job.status === 'Entregue' || job.status === 'Encerrado') &&
          job.deliveryDate &&
          isValid(parseISO(job.deliveryDate)),
      )
      .sort((a, b) => {
        const dateA = parseISO(a.deliveryDate!)
        const dateB = parseISO(b.deliveryDate!)
        return dateB.getTime() - dateA.getTime()
      })
    const lastDelivery = deliveredJobs.length > 0 ? deliveredJobs[0] : null
    return { totalPaid, activeServices, lastDelivery }
  }, [jobs])

  // Calculate overdue jobs
  const overdueJobs = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return jobs.filter((job) => {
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
  }, [jobs])

  if (!client) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <h2 className="text-2xl font-bold">Cliente não encontrado</h2>
        <Button asChild>
          <Link to="/clientes">Voltar para lista</Link>
        </Button>
      </div>
    )
  }

  const handleDeleteClient = async () => {
    try {
      await deleteClient(client.id)
      toast.success('Cliente removido com sucesso.')
      navigate('/clientes')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao remover cliente.')
    }
  }

  const handleDeleteJob = async (jobId: string) => {
    try {
      const jobPayments = getJobPayments(jobId)
      let shouldDeletePayments = false
      
      if (jobPayments.length > 0) {
        shouldDeletePayments = window.confirm(
          `Este projeto possui ${jobPayments.length} cobrança(s) vinculada(s). Deseja excluir ${jobPayments.length === 1 ? 'a cobrança' : 'as cobranças'} no CoreWeb e no Asaas?`
        )
      }
      
      await deleteJob(jobId, { deletePayments: shouldDeletePayments })
      toast.success('Projeto removido com sucesso.')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao remover trabalho.')
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTask(taskId)
      toast.success('Tarefa removida com sucesso.')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao remover tarefa.')
    }
  }

  const handleToggleTaskStatus = async (taskId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'completed' ? 'pending' : 'completed'
      await updateTask(taskId, { status: newStatus })
      toast.success(
        newStatus === 'completed' ? 'Tarefa concluída!' : 'Tarefa reaberta.',
      )
    } catch (error) {
      console.error(error)
      toast.error('Erro ao atualizar status.')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Ativo':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
      case 'Pausado':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
    }
  }

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      <Button
        variant="ghost"
        size="sm"
        asChild
        className="pl-0 hover:pl-2 transition-all hover:bg-transparent"
      >
        <Link
          to="/clientes"
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para Clientes
        </Link>
      </Button>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
        <div className="flex items-start gap-6">
          <div className="h-20 w-20 rounded-full bg-white dark:bg-card shadow-sm border flex items-center justify-center text-3xl font-light">
            {client.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl font-light text-foreground tracking-tight">
                {client.name}
              </h1>
              <Badge
                className={cn(
                  'rounded-full px-3',
                  getStatusColor(client.status),
                )}
              >
                {client.status}
              </Badge>
            </div>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              {client.website && (
                <a
                  href={client.website}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <Globe className="h-4 w-4" /> Site
                </a>
              )}
              {client.instagram && (
                <a
                  href={`https://instagram.com/${client.instagram.replace('@', '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <Instagram className="h-4 w-4" /> Instagram
                </a>
              )}
              {client.whatsapp && (
                <a
                  href={`https://wa.me/55${extractWhatsAppNumbers(client.whatsapp)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <svg
                    className="h-4 w-4"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.867 2.011-1.832.173-.297.173-.57.12-.669-.052-.099-.198-.198-.495-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                  </svg>
                  WhatsApp
                </a>
              )}
              {client.billing_email && (
                <span className="flex items-center gap-1">
                  <span className="font-semibold text-xs border rounded px-1">
                    Billing
                  </span>{' '}
                  {client.billing_email}
                </span>
              )}
            </div>
            {client.responsible_name && (
              <div className="text-sm text-muted-foreground mt-2">
                Responsável: <span className="font-medium">{client.responsible_name}</span>
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <EditClientDialog
            client={client}
            trigger={
              <Button variant="outline" className="rounded-full">
                Editar Perfil
              </Button>
            }
          />
          <DeleteConfirmDialog
            title="Excluir Cliente"
            description={`Tem certeza que deseja excluir ${client.name}?`}
            onConfirm={handleDeleteClient}
            trigger={
              <Button variant="destructive" className="rounded-full">
                Excluir
              </Button>
            }
          />
        </div>
      </div>

      {/* Stats Cards */}
      <ClientStatsCards
        totalPaid={stats.totalPaid}
        activeServices={stats.activeServices}
        lastDelivery={stats.lastDelivery}
      />

      {/* Overdue Jobs Alert */}
      {overdueJobs.length > 0 && (
        <Card className="bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-sm text-rose-900 dark:text-rose-100 mb-1">
                  Projetos Atrasados
                </h4>
                <p className="text-sm text-rose-700 dark:text-rose-300">
                  {overdueJobs.length} projeto(s) deste cliente estão com data de entrega vencida
                </p>
                <div className="mt-2 space-y-1">
                  {overdueJobs.slice(0, 3).map((job) => {
                    const today = new Date()
                    today.setHours(0, 0, 0, 0)
                    const deliveryDate = parseISO(job.deliveryDate!)
                    const daysOverdue = differenceInDays(today, deliveryDate)
                    return (
                      <p key={job.id} className="text-xs text-rose-600 dark:text-rose-400">
                        • {job.title} - {daysOverdue} dia(s) de atraso
                      </p>
                    )
                  })}
                  {overdueJobs.length > 3 && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      e mais {overdueJobs.length - 3} projeto(s)
                    </p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-2xl font-light">Cobranças</h3>
        </div>
        <PaymentsTable payments={payments} />
      </div>

      {/* Projects Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-2xl font-light">Projetos</h3>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/projetos" className="text-sm">
                Ver projetos
              </Link>
            </Button>
            <AddJobDialog
              defaultClientId={client.id}
              trigger={
                <Button
                  size="sm"
                  className="rounded-full bg-white text-black hover:bg-gray-100"
                >
                  + Novo Projeto
                </Button>
              }
            />
          </div>
        </div>
        <ProjectsTableWithFilters 
          jobs={jobs} 
          onDeleteJob={handleDeleteJob}
        />
      </div>

      {/* Tasks Section */}
      <div className="space-y-4 py-4">
        <div className="flex justify-between items-center">
          <h3 className="text-2xl font-light">Tarefas</h3>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/tarefas" className="text-sm">
                Ver tarefas
              </Link>
            </Button>
            <AddTaskDialog
              defaultClientId={client.id}
              trigger={
                <Button
                  size="sm"
                  className="rounded-full bg-white text-black hover:bg-gray-100"
                >
                  + Nova Tarefa
                </Button>
              }
            />
          </div>
        </div>
        <Card className="border-none shadow-sm bg-white dark:bg-card overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-none">
                <TableHead className="pl-6">Status</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead className="text-right pr-6">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientTasks.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center h-24 text-muted-foreground"
                  >
                    Nenhuma tarefa encontrada.
                  </TableCell>
                </TableRow>
              ) : (
                clientTasks.map((task) => (
                  <TableRow
                    key={task.id}
                    className="hover:bg-muted/30 border-b border-muted/50 last:border-0"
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
                        onClick={() => handleToggleTaskStatus(task.id, task.status)}
                      >
                        {task.status === 'completed' ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <div className="h-4 w-4 rounded-full border-2 border-current" />
                        )}
                      </Button>
                    </TableCell>
                    <TableCell className="font-medium pl-6">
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
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        {format(parseISO(task.dueDate), 'dd MMM, yyyy', {
                          locale: ptBR,
                        })}
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <EditTaskDialog task={task} />
                        <DeleteConfirmDialog
                          title="Excluir Tarefa"
                          description={`Tem certeza que deseja excluir ${task.title}?`}
                          onConfirm={() => handleDeleteTask(task.id)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        {[
          {
            title: 'Identidade Visual',
            icon: ImageIcon,
            link: client.visual_id_link,
            desc: 'Logos e Manuais',
          },
          {
            title: 'Drive Geral',
            icon: HardDrive,
            link: client.general_drive_link,
            desc: 'Arquivos Compartilhados',
          },
          {
            title: 'Documento de Acessos',
            icon: FileText,
            link: client.access_doc_link,
            desc: 'Credenciais',
          },
        ].map((item, i) => (
          <a
            key={i}
            href={item.link || '#'}
            target="_blank"
            rel="noreferrer"
            className={cn(
              'group block',
              !item.link && 'pointer-events-none opacity-50',
            )}
          >
            <Card className="h-full border-none shadow-sm hover:shadow-md transition-all bg-white dark:bg-card group-hover:bg-[#FAFAFA] dark:group-hover:bg-card/80">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {item.title}
                </CardTitle>
                <item.icon className="h-4 w-4 text-muted-foreground group-hover:text-black transition-colors" />
              </CardHeader>
              <CardContent>
                <div className="text-xs text-muted-foreground">{item.desc}</div>
              </CardContent>
            </Card>
          </a>
        ))}
      </div>
    </div>
  )
}
