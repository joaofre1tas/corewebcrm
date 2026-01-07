import { useParams } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Lock, Calendar, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { format, parseISO, isValid } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Job, Activity } from '@/types'
import { supabase } from '@/lib/supabase/client'
import { validatePassword } from '@/lib/publicShare'
import { ActivityTimeline } from '@/components/ActivityTimeline'
import { cn } from '@/lib/utils'

export default function PublicJobView() {
  const { token } = useParams<{ token: string }>()
  const [job, setJob] = useState<Job | null>(null)
  const [activities, setActivities] = useState<Activity[]>([])
  const [comments, setComments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [checkingPassword, setCheckingPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) {
      setError('Token inválido')
      setLoading(false)
      return
    }

    loadPublicJob()
  }, [token])

  const loadPublicJob = async () => {
    if (!token) return

    try {
      // Buscar job pelo token (sem autenticação)
      const { data: jobData, error: jobError } = await supabase
        .from('jobs')
        .select('*')
        .eq('public_share_token', token)
        .eq('public_share_enabled', true)
        .single()

      if (jobError || !jobData) {
        setError('Projeto não encontrado ou compartilhamento desabilitado')
        setLoading(false)
        return
      }

      // Mapear job
      const mappedJob: Job = {
        id: jobData.id,
        clientId: jobData.client_id,
        title: jobData.title,
        type: jobData.type as any,
        status: jobData.status as any,
        value: Number(jobData.value),
        startDate: jobData.start_date,
        deliveryDate: jobData.delivery_date,
        contractEndDate: jobData.contract_end_date || null,
        paymentType: jobData.payment_type as any,
        hasDiscount: jobData.has_discount,
        discountPercent: Number(jobData.discount_percent),
        contractLink: jobData.contract_link,
        requiresNf: jobData.requires_nf,
        billingType: (jobData.billing_type as 'PIX' | 'BOLETO') || 'PIX',
        autoCreatePayment: jobData.auto_create_payment,
        description: jobData.description || null,
        publicShareToken: jobData.public_share_token,
        publicShareEnabled: jobData.public_share_enabled,
        publicSharePassword: jobData.public_share_password,
        createdAt: jobData.created_at,
      }

      setJob(mappedJob)

      // Verificar se precisa de senha
      if (jobData.public_share_password) {
        setAuthenticated(false)
        setLoading(false)
        return
      }

      // Se não tem senha, carregar dados
      setAuthenticated(true)
      await loadJobData(mappedJob.id)
    } catch (err: any) {
      console.error('Erro ao carregar projeto público:', err)
      setError('Erro ao carregar projeto')
      setLoading(false)
    }
  }

  const loadJobData = async (jobId: string) => {
    try {
      // Carregar atividades
      const { data: activitiesData, error: activitiesError } = await supabase
        .from('activities')
        .select('*')
        .eq('entity_type', 'job')
        .eq('entity_id', jobId)
        .order('created_at', { ascending: false })

      if (!activitiesError && activitiesData) {
        const mappedActivities: Activity[] = activitiesData.map((act: any) => ({
          id: act.id,
          userId: act.user_id || '',
          type: act.type as Activity['type'],
          entityType: act.entity_type as Activity['entityType'],
          entityId: act.entity_id,
          description: act.description,
          metadata: act.metadata || {},
          createdAt: act.created_at,
        }))
        setActivities(mappedActivities)
      }

      // Carregar comentários
      const { data: commentsData, error: commentsError } = await supabase
        .from('job_comments')
        .select('*')
        .eq('job_id', jobId)
        .order('created_at', { ascending: false })

      if (!commentsError && commentsData) {
        setComments(commentsData)
      }
    } catch (err) {
      console.error('Erro ao carregar dados do projeto:', err)
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim() || !token || !job) return

    setPasswordError('')
    setCheckingPassword(true)

    try {
      const isValid = await validatePassword(password, job.publicSharePassword!)
      if (isValid) {
        setAuthenticated(true)
        await loadJobData(job.id)
      } else {
        setPasswordError('Senha incorreta')
      }
    } catch (err) {
      console.error('Erro ao validar senha:', err)
      setPasswordError('Erro ao validar senha')
    } finally {
      setCheckingPassword(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Em Andamento':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
      case 'Entregue':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
      case 'Cancelado':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300'
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Em Andamento':
        return <Clock className="h-5 w-5" />
      case 'Entregue':
        return <CheckCircle2 className="h-5 w-5" />
      case 'Cancelado':
        return <XCircle className="h-5 w-5" />
      default:
        return <Clock className="h-5 w-5" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
          <p className="text-muted-foreground">Carregando projeto...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center space-y-4">
            <XCircle className="h-12 w-12 mx-auto text-rose-500" />
            <h2 className="text-2xl font-semibold">Projeto não encontrado</h2>
            <p className="text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!job) {
    return null
  }

  // Tela de autenticação por senha
  if (!authenticated && job.publicSharePassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <Lock className="h-6 w-6 text-muted-foreground" />
              </div>
              <h2 className="text-2xl font-semibold">Acesso Protegido</h2>
              <p className="text-muted-foreground">
                Este projeto está protegido por senha. Digite a senha para
                continuar.
              </p>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Digite a senha"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setPasswordError('')
                  }}
                  disabled={checkingPassword}
                  className={passwordError ? 'border-rose-500' : ''}
                />
                {passwordError && (
                  <p className="text-sm text-rose-600">{passwordError}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={checkingPassword || !password.trim()}
              >
                {checkingPassword ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verificando...
                  </>
                ) : (
                  'Acessar Projeto'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Página pública do projeto
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-light tracking-tight mb-2">
            {job.title}
          </h1>
          <div className="flex items-center gap-3">
            <Badge
              className={cn(
                'shadow-none rounded-full px-3 py-1 flex items-center gap-2',
                getStatusColor(job.status),
              )}
            >
              {getStatusIcon(job.status)}
              {job.status}
            </Badge>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {job.startDate && (
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Data de Início</p>
                    <p className="font-medium">
                      {format(parseISO(job.startDate), "dd 'de' MMMM 'de' yyyy", {
                        locale: ptBR,
                      })}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {job.deliveryDate && (
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Data de Entrega Prevista
                    </p>
                    <p className="font-medium">
                      {format(parseISO(job.deliveryDate), "dd 'de' MMMM 'de' yyyy", {
                        locale: ptBR,
                      })}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Description */}
        {job.description && (
          <Card className="mb-8">
            <CardContent className="p-6">
              <h3 className="font-semibold mb-3">Sobre o Projeto</h3>
              <p className="text-muted-foreground whitespace-pre-wrap">
                {job.description}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Timeline */}
        {activities.length > 0 && (
          <Card className="mb-8">
            <CardContent className="p-6">
              <h3 className="font-semibold mb-4">Timeline de Atividades</h3>
              <ActivityTimeline activities={activities} />
            </CardContent>
          </Card>
        )}

        {/* Comments */}
        {comments.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <h3 className="font-semibold mb-4">Comentários</h3>
              <div className="space-y-4">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="border-b border-muted pb-4 last:border-0 last:pb-0"
                  >
                    <p className="text-sm text-muted-foreground mb-2">
                      {format(parseISO(comment.created_at), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", {
                        locale: ptBR,
                      })}
                    </p>
                    <p className="whitespace-pre-wrap">{comment.content}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty states */}
        {activities.length === 0 && comments.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">
                Ainda não há atividades ou comentários neste projeto.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

