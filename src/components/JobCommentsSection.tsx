import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import useCRMStore from '@/stores/useCRMStore'
import { JobComment } from '@/types'
import { MessageSquare, Send, Edit, Trash2, Loader2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { useAuth } from '@/components/AuthProvider'
import { cn } from '@/lib/utils'

interface JobCommentsSectionProps {
  jobId: string
}

export function JobCommentsSection({ jobId }: JobCommentsSectionProps) {
  const { fetchJobComments, addJobComment, updateJobComment, deleteJobComment } =
    useCRMStore()
  const { user } = useAuth()
  const [comments, setComments] = useState<JobComment[]>([])
  const [loading, setLoading] = useState(true)
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [commentToDelete, setCommentToDelete] = useState<JobComment | null>(null)

  const loadComments = useCallback(async () => {
    setLoading(true)
    try {
      const jobComments = await fetchJobComments(jobId)
      setComments(jobComments)
    } catch (error) {
      console.error('Error loading comments:', error)
      toast.error('Erro ao carregar comentários')
    } finally {
      setLoading(false)
    }
  }, [jobId, fetchJobComments])

  useEffect(() => {
    if (jobId) {
      loadComments()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return

    setSubmitting(true)
    try {
      await addJobComment(jobId, newComment.trim())
      setNewComment('')
      await loadComments()
      toast.success('Comentário adicionado!')
    } catch (error) {
      console.error('Error adding comment:', error)
      toast.error('Erro ao adicionar comentário')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStartEdit = (comment: JobComment) => {
    setEditingId(comment.id)
    setEditContent(comment.content)
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditContent('')
  }

  const handleSaveEdit = async (commentId: string) => {
    if (!editContent.trim()) return

    try {
      await updateJobComment(commentId, editContent.trim())
      setEditingId(null)
      setEditContent('')
      await loadComments()
      toast.success('Comentário atualizado!')
    } catch (error) {
      console.error('Error updating comment:', error)
      toast.error('Erro ao atualizar comentário')
    }
  }

  const handleDeleteClick = (comment: JobComment) => {
    setCommentToDelete(comment)
    setDeleteDialogOpen(true)
  }

  const handleDelete = async () => {
    if (!commentToDelete) return

    try {
      await deleteJobComment(commentToDelete.id)
      toast.success('Comentário removido!')
      await loadComments()
      setCommentToDelete(null)
    } catch (error) {
      console.error('Error deleting comment:', error)
      toast.error('Erro ao remover comentário')
    } finally {
      setDeleteDialogOpen(false)
    }
  }

  const isOwnComment = (comment: JobComment) => {
    return comment.userId === user?.id
  }

  return (
    <div className="space-y-4">
      {/* Add Comment Form */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <Textarea
          placeholder="Adicione um comentário ou nota sobre este projeto..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              if (newComment.trim() && !submitting) {
                handleSubmit(e as any)
              }
            }
          }}
          className="min-h-[100px]"
          disabled={submitting}
        />
        <div className="flex justify-end">
          <Button type="submit" disabled={submitting || !newComment.trim()}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Enviar
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Comments List */}
      {loading ? (
        <div className="flex items-center justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8">
          <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-2 opacity-50" />
          <p className="text-sm text-muted-foreground">
            Nenhum comentário ainda. Seja o primeiro a comentar!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <Card key={comment.id}>
              <CardContent className="p-4">
                {editingId === comment.id ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="min-h-[100px]"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCancelEdit}
                      >
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleSaveEdit(comment.id)}
                        disabled={!editContent.trim()}
                      >
                        Salvar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm whitespace-pre-wrap mb-2">
                      {comment.content}
                    </p>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(comment.createdAt), {
                          addSuffix: true,
                          locale: ptBR,
                        })}
                        {comment.updatedAt !== comment.createdAt && ' (editado)'}
                      </p>
                      {isOwnComment(comment) && (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleStartEdit(comment)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteClick(comment)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Excluir Comentário"
        description="Tem certeza que deseja excluir este comentário? Esta ação não pode ser desfeita."
      />
    </div>
  )
}

