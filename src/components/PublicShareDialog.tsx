import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import useCRMStore from '@/stores/useCRMStore'
import { getPublicJobUrl } from '@/lib/publicShare'
import { Share2, Copy, Check, Loader2 } from 'lucide-react'
import { Job } from '@/types'

interface PublicShareDialogProps {
  job: Job
  trigger?: React.ReactNode
}

export function PublicShareDialog({ job, trigger }: PublicShareDialogProps) {
  const [open, setOpen] = useState(false)
  const [enabled, setEnabled] = useState(job.publicShareEnabled || false)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const { updateJobPublicShare } = useCRMStore()

  useEffect(() => {
    setEnabled(job.publicShareEnabled || false)
  }, [job.publicShareEnabled])

  const handleToggle = async (newEnabled: boolean) => {
    setLoading(true)
    try {
      await updateJobPublicShare(job.id, newEnabled, password || null)
      setEnabled(newEnabled)
      if (newEnabled) {
        toast.success('Compartilhamento público habilitado!')
      } else {
        toast.success('Compartilhamento público desabilitado!')
        setPassword('')
      }
    } catch (error: any) {
      console.error('Erro ao atualizar compartilhamento:', error)
      toast.error(
        error?.message || 'Erro ao atualizar compartilhamento público.',
      )
      setEnabled(!newEnabled) // Revert on error
    } finally {
      setLoading(false)
    }
  }

  const handleSavePassword = async () => {
    if (!enabled) {
      toast.error('Habilite o compartilhamento primeiro')
      return
    }

    setLoading(true)
    try {
      await updateJobPublicShare(job.id, true, password || null)
      toast.success('Senha atualizada com sucesso!')
      setPassword('')
    } catch (error: any) {
      console.error('Erro ao atualizar senha:', error)
      toast.error(error?.message || 'Erro ao atualizar senha.')
    } finally {
      setLoading(false)
    }
  }

  const handleCopyLink = async () => {
    if (!job.publicShareToken) {
      toast.error('Gere um link primeiro habilitando o compartilhamento')
      return
    }

    const url = getPublicJobUrl(job.publicShareToken)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success('Link copiado para a área de transferência!')
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Erro ao copiar link:', error)
      toast.error('Erro ao copiar link.')
    }
  }

  const publicUrl = job.publicShareToken
    ? getPublicJobUrl(job.publicShareToken)
    : null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Share2 className="h-4 w-4 mr-2" />
            Compartilhar
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Compartilhamento Público</DialogTitle>
          <DialogDescription>
            Compartilhe este projeto com seu cliente através de um link público.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Toggle para habilitar/desabilitar */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="share-enabled" className="text-base">
                Compartilhamento Público
              </Label>
              <p className="text-sm text-muted-foreground">
                Permite que o cliente visualize o progresso do projeto sem fazer
                login
              </p>
            </div>
            <Switch
              id="share-enabled"
              checked={enabled}
              onCheckedChange={handleToggle}
              disabled={loading}
            />
          </div>

          {/* Link público */}
          {enabled && publicUrl && (
            <div className="space-y-2">
              <Label>Link Público</Label>
              <div className="flex items-center gap-2">
                <Input
                  value={publicUrl}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopyLink}
                  disabled={loading}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Compartilhe este link com seu cliente
              </p>
            </div>
          )}

          {/* Campo de senha */}
          {enabled && (
            <div className="space-y-2">
              <Label htmlFor="share-password">Senha (Opcional)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="share-password"
                  type="password"
                  placeholder="Deixe em branco para acesso sem senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <Button
                  onClick={handleSavePassword}
                  disabled={loading || !password.trim()}
                  size="sm"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Salvar'
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Adicione uma senha para proteger o acesso ao link público
              </p>
            </div>
          )}

          {/* Informações */}
          {enabled && (
            <div className="rounded-lg bg-muted p-4 space-y-2">
              <p className="text-sm font-medium">O que o cliente verá:</p>
              <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                <li>Status do projeto</li>
                <li>Data de entrega prevista</li>
                <li>Timeline de atividades</li>
                <li>Comentários do projeto</li>
              </ul>
              <p className="text-xs text-muted-foreground mt-2">
                Informações sensíveis como valores e dados financeiros não serão
                exibidos.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


