import { useParams, useNavigate, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import useCRMStore from '@/stores/useCRMStore'
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  FileText,
  MessageSquare,
  TrendingUp,
  AlertCircle,
} from 'lucide-react'
import { format, parseISO, isValid, isBefore, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { JobFilesSection } from '@/components/JobFilesSection'
import { JobCommentsSection } from '@/components/JobCommentsSection'
import { JobMovementsSection } from '@/components/JobMovementsSection'
import { EditJobDialog } from '@/components/EditJobDialog'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { PublicShareDialog } from '@/components/PublicShareDialog'
import { toast } from 'sonner'
import { cn, getJobFinalValue } from '@/lib/utils'

export default function JobDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    getJobById,
    deleteJob,
    getClientById,
    getJobPayments,
  } = useCRMStore()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const job = id ? getJobById(id) : undefined
  const client = job ? getClientById(job.clientId) : undefined

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <h2 className="text-2xl font-bold">Projeto não encontrado</h2>
        <Button asChild>
          <Link to="/projetos">Voltar para lista</Link>
        </Button>
      </div>
    )
  }

  const handleDelete = async () => {
    try {
      const jobPayments = getJobPayments(job.id)
      let shouldDeletePayments = false
      
      if (jobPayments.length > 0) {
        shouldDeletePayments = window.confirm(
          `Este projeto possui ${jobPayments.length} cobrança(s) vinculada(s). Deseja excluir ${jobPayments.length === 1 ? 'a cobrança' : 'as cobranças'} no CoreWeb e no Asaas?`
        )
      }
      
      await deleteJob(job.id, { deletePayments: shouldDeletePayments })
      toast.success('Projeto removido com sucesso.')
      navigate('/projetos')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao remover projeto.')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Em Andamento':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
      case 'Entregue':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
      case 'Cancelado':
        return 'bg-rose-50 text-rose-700 dark:bg-rose-900 dark:text-rose-300'
      default:
        return 'bg-gray-50 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  // Check if job is overdue
  const isJobOverdue = (() => {
    if (!job.deliveryDate || job.status === 'Entregue' || job.status === 'Cancelado') {
      return null
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const deliveryDate = parseISO(job.deliveryDate)
    deliveryDate.setHours(0, 0, 0, 0)
    if (isBefore(deliveryDate, today)) {
      return {
        daysOverdue: differenceInDays(today, deliveryDate),
        deliveryDate,
      }
    }
    return null
  })()

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/projetos')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-light tracking-tight">{job.title}</h1>
            {client && (
              <p className="text-muted-foreground text-sm mt-1">
                Cliente: <Link to={`/clientes/${client.id}`} className="hover:underline">{client.name}</Link>
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PublicShareDialog job={job} />
          <EditJobDialog job={job} />
          <DeleteConfirmDialog
            open={deleteDialogOpen}
            onOpenChange={setDeleteDialogOpen}
            onConfirm={handleDelete}
            title="Excluir Projeto"
            description="Tem certeza que deseja excluir este projeto? Esta ação não pode ser desfeita."
          />
          <Button
            variant="destructive"
            onClick={() => setDeleteDialogOpen(true)}
          >
            Excluir
          </Button>
        </div>
      </div>

      {/* Overdue Alert */}
      {isJobOverdue && (
        <Card className="bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-sm text-rose-900 dark:text-rose-100 mb-1">
                  Projeto Atrasado
                </h4>
                <p className="text-sm text-rose-700 dark:text-rose-300">
                  Este projeto está {isJobOverdue.daysOverdue} dia(s) atrasado. A data prevista de entrega era {format(isJobOverdue.deliveryDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className={cn('text-xs', getStatusColor(job.status))}>
              {job.status}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Valor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(getJobFinalValue(job))}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Início
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              {job.startDate && isValid(parseISO(job.startDate))
                ? format(parseISO(job.startDate), 'dd/MM/yyyy', { locale: ptBR })
                : '-'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tipo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="outline">{job.type}</Badge>
          </CardContent>
        </Card>
      </div>

      {/* Description */}
      {job.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Descrição
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{job.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Movements */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Movimentações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <JobMovementsSection jobId={job.id} />
        </CardContent>
      </Card>

      {/* Files */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Arquivos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <JobFilesSection jobId={job.id} />
        </CardContent>
      </Card>

      {/* Comments */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Comentários e Notas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <JobCommentsSection jobId={job.id} />
        </CardContent>
      </Card>
    </div>
  )
}

