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
import { AddClientDialog } from '@/components/AddClientDialog'
import { EditClientDialog } from '@/components/EditClientDialog'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { ExportDialog } from '@/components/ExportDialog'
import useCRMStore from '@/stores/useCRMStore'
import {
  Search,
  ExternalLink,
  Instagram,
  Link as LinkIcon,
  RefreshCw,
  MoreHorizontal,
  Globe,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Payment } from '@/types'
import { useIsMobile } from '@/hooks/use-mobile'

export default function Clients() {
  const { clients, payments, deleteClient, syncClientToAsaas } = useCRMStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [syncingId, setSyncingId] = useState<string | null>(null)
  const navigate = useNavigate()
  const isMobile = useIsMobile()

  const filteredClients = clients.filter((client) =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleDelete = async (id: string) => {
    try {
      await deleteClient(id)
      toast.success('Cliente removido com sucesso.')
    } catch (error) {
      console.error(error)
      toast.error('Erro ao remover cliente.')
    }
  }

  const handleSyncAsaas = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setSyncingId(id)
    try {
      await syncClientToAsaas(id)
      toast.success('Cliente vinculado ao Asaas com sucesso!')
    } catch (error: any) {
      console.error(error)
      const errorMessage =
        error?.message || 'Erro desconhecido ao vincular cliente ao Asaas'
      toast.error(`Erro ao vincular cliente ao Asaas: ${errorMessage}`, {
        duration: 5000,
      })
    } finally {
      setSyncingId(null)
    }
  }

  const getFinancialStatus = (clientId: string) => {
    const clientPayments = payments.filter((p) => p.clientId === clientId)

    if (clientPayments.length === 0) {
      return {
        label: 'Sem Pagamentos',
        class: 'bg-muted text-muted-foreground',
      }
    }

    if (clientPayments.some((p) => p.status === 'overdue')) {
      return {
        label: 'Em Atraso',
        class:
          'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
      }
    }

    if (clientPayments.some((p) => p.status === 'pending')) {
      return {
        label: 'Pendente',
        class:
          'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
      }
    }

    // Default to paid if no overdue or pending, and has payments
    return {
      label: 'Em Dia',
      class:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-light tracking-tight">Clientes</h2>
          <p className="text-muted-foreground text-sm">
            Gerencie sua base de clientes e integrações financeiras.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportDialog
            type="clients"
            clients={clients}
            defaultFormat="excel"
          />
          <AddClientDialog
            trigger={
              <Button className="rounded-full bg-black text-white px-6 hover:bg-black/80">
                + Criar Cliente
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
              placeholder="Buscar clientes..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="max-w-sm border-none shadow-none focus-visible:ring-0 bg-transparent pl-0 h-auto placeholder:text-muted-foreground"
            />
          </div>

          {isMobile ? (
            <div className="p-4 space-y-4">
              {filteredClients.length === 0 ? (
                <div className="h-24 text-center text-muted-foreground flex items-center justify-center">
                  Nenhum cliente encontrado.
                </div>
              ) : (
                filteredClients.map((client) => {
                  const financialStatus = getFinancialStatus(client.id)
                  return (
                    <Card
                      key={client.id}
                      className="cursor-pointer hover:bg-muted/30 transition-colors"
                      onClick={() => navigate(`/clientes/${client.id}`)}
                    >
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="h-10 w-10 rounded-full bg-primary/5 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                              {client.name.charAt(0)}
                            </div>
                            <div className="flex flex-col min-w-0 flex-1">
                              <span className="text-base font-medium truncate">{client.name}</span>
                              <span className="text-xs text-muted-foreground font-normal">
                                {client.type}
                              </span>
                            </div>
                          </div>
                          <div
                            className="flex items-center gap-1 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <EditClientDialog client={client} />
                            <DeleteConfirmDialog
                              title="Excluir Cliente"
                              description={`Tem certeza que deseja excluir ${client.name}?`}
                              onConfirm={() => handleDelete(client.id)}
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              asChild
                              className="rounded-full h-8 w-8 p-0"
                            >
                              <Link to={`/clientes/${client.id}`}>
                                <MoreHorizontal className="h-4 w-4" />
                              </Link>
                            </Button>
                          </div>
                        </div>
                        
                        <div className="space-y-2 pt-2 border-t">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">Site</span>
                            {client.website ? (
                              <a
                                href={client.website}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Globe className="h-3.5 w-3.5" />
                                Visitar
                                <ExternalLink className="h-3 w-3 opacity-50" />
                              </a>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )}
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">Instagram</span>
                            {client.instagram ? (
                              <a
                                href={`https://instagram.com/${client.instagram.replace('@', '')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Instagram className="h-3.5 w-3.5" />
                                {client.instagram}
                              </a>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )}
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">Status Financeiro</span>
                            <Badge
                              className={cn(
                                'shadow-none rounded-full px-3 font-medium border-none',
                                financialStatus.class,
                              )}
                            >
                              {financialStatus.label}
                            </Badge>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">Asaas</span>
                            {client.asaas_customer_id ? (
                              <Badge
                                variant="outline"
                                className="rounded-full gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400"
                              >
                                <LinkIcon className="h-3 w-3" /> Integrado
                              </Badge>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs rounded-full gap-1.5"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleSyncAsaas(e, client.id)
                                }}
                                disabled={syncingId === client.id}
                                title="Vincular ao Asaas"
                              >
                                {syncingId === client.id ? (
                                  <RefreshCw className="h-3 w-3 animate-spin" />
                                ) : (
                                  <LinkIcon className="h-3 w-3" />
                                )}
                                Vincular
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          ) : (
            <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-none">
                <TableHead className="w-[250px] pl-6">Nome</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>Instagram</TableHead>
                <TableHead>Status Financeiro</TableHead>
                <TableHead>Asaas</TableHead>
                <TableHead className="text-right pr-6">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClients.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    Nenhum cliente encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filteredClients.map((client) => {
                  const financialStatus = getFinancialStatus(client.id)
                  return (
                    <TableRow
                      key={client.id}
                      className="cursor-pointer hover:bg-muted/30 border-b border-muted/50 last:border-0 transition-colors"
                      onClick={() => navigate(`/clientes/${client.id}`)}
                    >
                      <TableCell className="font-medium flex items-center gap-3 pl-6 py-4">
                        <div className="h-10 w-10 rounded-full bg-primary/5 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                          {client.name.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-base">{client.name}</span>
                          <span className="text-xs text-muted-foreground font-normal">
                            {client.type}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {client.website ? (
                          <a
                            href={client.website}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors w-fit"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Globe className="h-3.5 w-3.5" />
                            Site
                            <ExternalLink className="h-3 w-3 opacity-50" />
                          </a>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            -
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {client.instagram ? (
                          <a
                            href={`https://instagram.com/${client.instagram.replace('@', '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors w-fit"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Instagram className="h-3.5 w-3.5" />
                            {client.instagram}
                          </a>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            -
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={cn(
                            'shadow-none rounded-full px-3 font-medium border-none',
                            financialStatus.class,
                          )}
                        >
                          {financialStatus.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {client.asaas_customer_id ? (
                          <Badge
                            variant="outline"
                            className="rounded-full gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400"
                          >
                            <LinkIcon className="h-3 w-3" /> Integrado
                          </Badge>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs rounded-full gap-1.5"
                            onClick={(e) => handleSyncAsaas(e, client.id)}
                            disabled={syncingId === client.id}
                            title="Vincular ao Asaas"
                          >
                            {syncingId === client.id ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <LinkIcon className="h-3 w-3" />
                            )}
                            Vincular
                          </Button>
                        )}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div
                          className="flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <EditClientDialog client={client} />
                          <DeleteConfirmDialog
                            title="Excluir Cliente"
                            description={`Tem certeza que deseja excluir ${client.name}?`}
                            onConfirm={() => handleDelete(client.id)}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            asChild
                            className="rounded-full h-8 w-8 p-0"
                          >
                            <Link to={`/clientes/${client.id}`}>
                              <MoreHorizontal className="h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
