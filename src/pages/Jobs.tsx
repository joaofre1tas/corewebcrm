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
import { Badge } from '@/components/ui/badge'
import { AddJobDialog } from '@/components/AddJobDialog'
import { EditJobDialog } from '@/components/EditJobDialog'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { ExportDialog } from '@/components/ExportDialog'
import useCRMStore from '@/stores/useCRMStore'
import { Search, Calendar, Plus, Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn, getJobFinalValue } from '@/lib/utils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { JobStatus } from '@/types'
import { useIsMobile } from '@/hooks/use-mobile'

export default function Jobs() {
  const { jobs, clients, deleteJob, updateJob, getJobPayments } = useCRMStore()
  const isMobile = useIsMobile()
  const [searchTerm, setSearchTerm] = useState('')

  const getClientName = (id: string) =>
    clients.find((c) => c.id === id)?.name || 'Cliente Desconhecido'

  const filteredJobs = jobs.filter(
    (job) =>
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getClientName(job.clientId)
        .toLowerCase()
        .includes(searchTerm.toLowerCase()),
  )

  const handleDelete = async (id: string) => {
    try {
      const jobPayments = getJobPayments(id)
      let shouldDeletePayments = false
      
      if (jobPayments.length > 0) {
        shouldDeletePayments = window.confirm(
          `Este projeto possui ${jobPayments.length} cobrança(s) vinculada(s). Deseja excluir ${jobPayments.length === 1 ? 'a cobrança' : 'as cobranças'} no CoreWeb e no Asaas?`
        )
      }
      
      await deleteJob(id, { deletePayments: shouldDeletePayments })
      toast.success('Projeto removido com sucesso.')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao remover projeto.')
    }
  }

  const handleStatusChange = async (jobId: string, newStatus: JobStatus) => {
    try {
      const updateData: { status: JobStatus; deliveryDate?: string } = {
        status: newStatus,
      }
      
      // Se mudando para "Entregue", atualiza deliveryDate para a data atual
      if (newStatus === 'Entregue') {
        updateData.deliveryDate = new Date().toISOString()
      }
      
      // Se mudando para "Cancelado", verificar se há cobranças e perguntar se quer excluir
      if (newStatus === 'Cancelado') {
        const jobPayments = getJobPayments(jobId)
        if (jobPayments.length > 0) {
          const shouldDelete = window.confirm(
            `Este projeto possui ${jobPayments.length} cobrança(s) vinculada(s). Deseja excluir ${jobPayments.length === 1 ? 'a cobrança' : 'as cobranças'} no CoreWeb e no Asaas?`
          )
          if (shouldDelete) {
            await updateJob(jobId, updateData, { deletePayments: true })
            toast.success('Status do projeto atualizado e cobranças excluídas com sucesso.')
            return
          }
        }
      }
      
      await updateJob(jobId, updateData)
      toast.success('Status do projeto atualizado com sucesso.')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao atualizar status do projeto.')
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

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-light tracking-tight">Projetos</h2>
          <p className="text-muted-foreground text-sm">
            Todos os serviços e contratos ativos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportDialog
            type="jobs"
            jobs={jobs}
            clients={clients}
            defaultFormat="excel"
          />
          <AddJobDialog
            trigger={
              <Button className="rounded-full bg-white text-black px-6 hover:bg-gray-100">
                + Novo Projeto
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
              placeholder="Buscar projetos ou clientes..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="max-w-sm border-none shadow-none focus-visible:ring-0 bg-transparent pl-0 h-auto placeholder:text-muted-foreground"
            />
          </div>

          {isMobile ? (
            <div className="p-4 space-y-4">
              {filteredJobs.length === 0 ? (
                <div className="h-24 text-center text-muted-foreground flex items-center justify-center">
                  Nenhum projeto encontrado.
                </div>
              ) : (
                filteredJobs.map((job) => (
                  <Card key={job.id} className="hover:bg-muted/30 transition-colors">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/projetos/${job.id}`}
                            className="hover:underline"
                          >
                            <h3 className="font-medium text-base">{job.title}</h3>
                          </Link>
                          <Link
                            to={`/clientes/${job.clientId}`}
                            className="text-sm text-muted-foreground hover:underline"
                          >
                            {getClientName(job.clientId)}
                          </Link>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <EditJobDialog job={job} />
                          <DeleteConfirmDialog
                            title="Excluir Projeto"
                            description={`Tem certeza que deseja excluir ${job.title}?`}
                            onConfirm={() => handleDelete(job.id)}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            asChild
                            className="rounded-full h-8 w-8 p-0"
                          >
                            <Link to={`/projetos/${job.id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2 pt-2 border-t">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Tipo</span>
                          <Badge
                            variant="outline"
                            className="font-normal rounded-full px-3"
                          >
                            {job.type}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Valor</span>
                          <span className="font-medium">
                            {getJobFinalValue(job).toLocaleString('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            })}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Início</span>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {format(parseISO(job.startDate), 'dd/MM/yyyy', {
                              locale: ptBR,
                            })}
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Status</span>
                          <Select
                            value={job.status}
                            onValueChange={(value) =>
                              handleStatusChange(job.id, value as JobStatus)
                            }
                          >
                            <SelectTrigger
                              className={cn(
                                'w-auto h-auto p-0 pr-2 border-none shadow-none bg-transparent',
                                'hover:bg-transparent focus:ring-0 focus:ring-offset-0',
                                'data-[state=open]:bg-transparent',
                              )}
                            >
                              <SelectValue>
                                <Badge
                                  className={cn(
                                    'shadow-none rounded-full px-3',
                                    getStatusColor(job.status),
                                  )}
                                >
                                  {job.status}
                                </Badge>
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Em Andamento">Em Andamento</SelectItem>
                              <SelectItem value="Entregue">Entregue</SelectItem>
                              <SelectItem value="Cancelado">Cancelado</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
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
                <TableHead className="pl-6">Título</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Início</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right pr-6">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredJobs.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-muted-foreground"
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
                    <TableCell className="font-medium pl-6 py-4">
                      <Link
                        to={`/projetos/${job.id}`}
                        className="hover:underline cursor-pointer"
                      >
                        {job.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <Link
                        to={`/clientes/${job.clientId}`}
                        className="hover:underline cursor-pointer"
                      >
                        {getClientName(job.clientId)}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="font-normal rounded-full px-3"
                      >
                        {job.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {getJobFinalValue(job).toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {format(parseISO(job.startDate), 'dd/MM/yyyy', {
                          locale: ptBR,
                        })}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="relative inline-block">
                        <Badge
                          className={cn(
                            'shadow-none rounded-full px-3 pointer-events-none',
                            getStatusColor(job.status),
                          )}
                        >
                          {job.status}
                        </Badge>
                        <Select
                          value={job.status}
                          onValueChange={(value) =>
                            handleStatusChange(job.id, value as JobStatus)
                          }
                        >
                          <SelectTrigger
                            className={cn(
                              'w-full h-full p-0 absolute inset-0 border-none shadow-none bg-transparent',
                              'hover:bg-transparent focus:ring-0 focus:ring-offset-0',
                              'data-[state=open]:bg-transparent opacity-0 cursor-pointer',
                            )}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Em Andamento">Em Andamento</SelectItem>
                            <SelectItem value="Entregue">Entregue</SelectItem>
                            <SelectItem value="Cancelado">Cancelado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          asChild
                          className="h-8 w-8 p-0"
                        >
                          <Link to={`/projetos/${job.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <EditJobDialog job={job} />
                        <DeleteConfirmDialog
                          title="Excluir Projeto"
                          description={`Tem certeza que deseja excluir ${job.title}?`}
                          onConfirm={() => handleDelete(job.id)}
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
    </div>
  )
}
