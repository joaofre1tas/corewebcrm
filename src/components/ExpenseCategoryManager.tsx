import { useState } from 'react'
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
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Settings } from 'lucide-react'
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog'
import { ExpenseCategory as ExpenseCategoryType } from '@/types'

export function ExpenseCategoryManager({
  trigger,
}: {
  trigger?: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const {
    expenseCategories,
    addExpenseCategory,
    updateExpenseCategory,
    deleteExpenseCategory,
  } = useCRMStore()

  const handleAdd = async () => {
    if (!newCategoryName.trim()) {
      toast.error('Nome da categoria é obrigatório')
      return
    }

    try {
      await addExpenseCategory(newCategoryName.trim())
      toast.success('Categoria adicionada com sucesso!')
      setNewCategoryName('')
    } catch (error: any) {
      console.error('Erro ao adicionar categoria:', error)
      if (error?.code === '23505') {
        toast.error('Esta categoria já existe')
      } else {
        toast.error('Erro ao adicionar categoria')
      }
    }
  }

  const handleStartEdit = (category: ExpenseCategoryType) => {
    setEditingId(category.id)
    setEditValue(category.name)
  }

  const handleSaveEdit = async (id: string) => {
    if (!editValue.trim()) {
      toast.error('Nome da categoria é obrigatório')
      return
    }

    try {
      await updateExpenseCategory(id, editValue.trim())
      toast.success('Categoria atualizada com sucesso!')
      setEditingId(null)
      setEditValue('')
    } catch (error: any) {
      console.error('Erro ao atualizar categoria:', error)
      if (error?.code === '23505') {
        toast.error('Esta categoria já existe')
      } else {
        toast.error('Erro ao atualizar categoria')
      }
    }
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditValue('')
  }

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteExpenseCategory(id)
      toast.success(`Categoria "${name}" removida com sucesso!`)
    } catch (error) {
      console.error('Erro ao remover categoria:', error)
      toast.error('Erro ao remover categoria')
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Settings className="mr-2 h-4 w-4" /> Gerenciar Categorias
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Gerenciar Categorias de Despesas</DialogTitle>
          <DialogDescription>
            Adicione, edite ou remova categorias de despesas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Add new category */}
          <div className="flex gap-2">
            <Input
              placeholder="Nome da nova categoria"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleAdd()
                }
              }}
            />
            <Button onClick={handleAdd}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Categories list */}
          <div className="border rounded-lg max-h-[400px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenseCategories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center text-muted-foreground">
                      Nenhuma categoria cadastrada
                    </TableCell>
                  </TableRow>
                ) : (
                  expenseCategories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>
                        {editingId === category.id ? (
                          <Input
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleSaveEdit(category.id)
                              } else if (e.key === 'Escape') {
                                handleCancelEdit()
                              }
                            }}
                            autoFocus
                            className="w-full"
                          />
                        ) : (
                          <Badge variant="outline" className="font-normal">
                            {category.name}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {editingId === category.id ? (
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSaveEdit(category.id)}
                            >
                              Salvar
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={handleCancelEdit}
                            >
                              Cancelar
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleStartEdit(category)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <DeleteConfirmDialog
                              title="Excluir Categoria"
                              description={`Tem certeza que deseja excluir a categoria "${category.name}"?`}
                              onConfirm={() => handleDelete(category.id, category.name)}
                            />
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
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


