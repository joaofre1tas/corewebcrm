import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import useCRMStore from '@/stores/useCRMStore'
import { toast } from 'sonner'
import { Pencil, Calendar as CalendarIcon } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { cn, currencyMask, parseCurrency, formatCurrency } from '@/lib/utils'
import { Expense, RecurrenceType } from '@/types'
import { ExpenseCategoryManager } from '@/components/ExpenseCategoryManager'

const expenseSchema = z
  .object({
    name: z.string().min(2, 'O nome é obrigatório'),
    value: z.string().min(1, 'O valor é obrigatório').refine(
      (val) => {
        const num = parseFloat(val.replace(/[^\d,]/g, '').replace(',', '.'))
        return !isNaN(num) && num > 0
      },
      { message: 'O valor deve ser maior que zero' }
    ),
    description: z.string().optional(),
    category: z.string().min(1, 'Selecione uma categoria'),
    paymentMethod: z.enum(['PIX', 'BOLETO', 'CARTAO_CREDITO']),
    status: z.enum(['paid', 'pending', 'overdue']),
    dueDate: z.date().optional(),
    paymentDate: z.date().optional(),
    isRecurring: z.boolean().default(false),
    recurrenceInterval: z.coerce.number().optional(),
    recurrenceType: z.enum(['days', 'weeks', 'months']).optional(),
    recurrenceEndDate: z.date().optional(),
    jobId: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.status === 'pending' && !data.dueDate) {
        return false
      }
      return true
    },
    {
      message: 'Data de vencimento é obrigatória para despesas pendentes',
      path: ['dueDate'],
    },
  )
  .refine(
    (data) => {
      if (data.status === 'paid' && !data.paymentDate) {
        return false
      }
      return true
    },
    {
      message: 'Data de pagamento é obrigatória para despesas pagas',
      path: ['paymentDate'],
    },
  )
  .refine(
    (data) => {
      if (data.isRecurring) {
        if (!data.recurrenceInterval || data.recurrenceInterval < 1)
          return false
        if (!data.recurrenceType) return false
      }
      return true
    },
    {
      message: 'Configuração de recorrência inválida',
      path: ['recurrenceInterval'],
    },
  )

interface EditExpenseDialogProps {
  expense: Expense
  trigger?: React.ReactNode
}

export function EditExpenseDialog({
  expense,
  trigger,
}: EditExpenseDialogProps) {
  const [open, setOpen] = useState(false)
  const { jobs, updateExpense, expenseCategories } = useCRMStore()

  const form = useForm<z.infer<typeof expenseSchema>>({
    resolver: zodResolver(expenseSchema) as any,
    defaultValues: {
      name: expense.name,
      value: formatCurrency(expense.value),
      description: expense.description || '',
      category: expense.category,
      paymentMethod: expense.paymentMethod,
      status: expense.status,
      dueDate: expense.dueDate ? parseISO(expense.dueDate) : undefined,
      paymentDate: expense.paymentDate ? parseISO(expense.paymentDate) : undefined,
      isRecurring: expense.isRecurring || false,
      recurrenceInterval: expense.recurrenceInterval || 1,
      recurrenceType: expense.recurrenceType || 'months',
      recurrenceEndDate: expense.recurrenceEndDate ? parseISO(expense.recurrenceEndDate) : undefined,
      jobId: expense.jobId || '',
    },
  })

  const watchStatus = form.watch('status')
  const watchIsRecurring = form.watch('isRecurring')
  const watchDueDate = form.watch('dueDate')

  const onSubmit = async (values: z.infer<typeof expenseSchema>) => {
    try {
      // Validate: cannot set status to overdue if due date hasn't passed
      if (values.status === 'overdue' && values.dueDate) {
        const dueDate = new Date(values.dueDate)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        if (dueDate >= today) {
          toast.error('Não é possível marcar como vencida uma despesa cuja data de vencimento ainda não passou.')
          return
        }
      }

      await updateExpense(expense.id, {
        name: values.name,
        value: parseCurrency(values.value),
        description: values.description || '',
        paymentDate: values.paymentDate ? format(values.paymentDate, 'yyyy-MM-dd') : null,
        category: values.category,
        paymentMethod: values.paymentMethod,
        status: values.status,
        dueDate: values.dueDate ? format(values.dueDate, 'yyyy-MM-dd') : null,
        isRecurring: values.isRecurring,
        recurrenceInterval: values.isRecurring ? values.recurrenceInterval : null,
        recurrenceType: values.isRecurring ? values.recurrenceType : null,
        recurrenceEndDate: values.isRecurring && values.recurrenceEndDate 
          ? format(values.recurrenceEndDate, 'yyyy-MM-dd') 
          : null,
        jobId: values.jobId || null,
      })
      toast.success('Despesa atualizada com sucesso!')
      setOpen(false)
    } catch (error: any) {
      console.error('Erro ao atualizar despesa:', error)
      const errorMessage =
        error?.message || 'Erro desconhecido ao atualizar despesa'
      toast.error(`Erro ao atualizar despesa: ${errorMessage}`, {
        duration: 6000,
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="icon">
            <Pencil className="h-4 w-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Despesa</DialogTitle>
          <DialogDescription>
            Atualize as informações da despesa.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome da Despesa</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ex: Pagamento de servidor"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="value"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor (R$)</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="0,00"
                        {...field}
                        onChange={(e) => {
                          const masked = currencyMask(e.target.value)
                          field.onChange(masked)
                        }}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel>Categoria</FormLabel>
                      <ExpenseCategoryManager
                        trigger={
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                          >
                            Gerenciar
                          </Button>
                        }
                      />
                    </div>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {expenseCategories.length === 0 ? (
                          <SelectItem value="" disabled>
                            Nenhuma categoria disponível
                          </SelectItem>
                        ) : (
                          expenseCategories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.name}>
                              {cat.name}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Descreva a despesa..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Forma de Pagamento</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="PIX">Pix</SelectItem>
                      <SelectItem value="BOLETO">Boleto</SelectItem>
                      <SelectItem value="CARTAO_CREDITO">Cartão de Crédito</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Data de Vencimento</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            'w-full pl-3 text-left font-normal hover:bg-muted hover:text-foreground',
                            !field.value && 'text-muted-foreground',
                          )}
                        >
                          {field.value ? (
                            format(field.value, 'PPP', { locale: ptBR })
                          ) : (
                            <span>Selecione a data</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) => date < new Date('1900-01-01')}
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pending">Pendente</SelectItem>
                        <SelectItem value="paid">Paga</SelectItem>
                        <SelectItem 
                          value="overdue"
                          disabled={(() => {
                            if (!watchDueDate) return true
                            const dueDate = new Date(watchDueDate)
                            const today = new Date()
                            today.setHours(0, 0, 0, 0)
                            return dueDate >= today
                          })()}
                        >
                          Vencida
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {watchStatus === 'paid' && (
                <FormField
                  control={form.control}
                  name="paymentDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Data de Pagamento</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                'w-full pl-3 text-left font-normal hover:bg-muted hover:text-foreground',
                                !field.value && 'text-muted-foreground',
                              )}
                            >
                              {field.value ? (
                                format(field.value, 'PPP', { locale: ptBR })
                              ) : (
                                <span>Selecione a data</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => date < new Date('1900-01-01')}
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <FormField
              control={form.control}
              name="jobId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Projeto (Opcional)</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(value === 'none' ? '' : value)}
                    value={field.value || 'none'}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Nenhum projeto" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">Nenhum projeto</SelectItem>
                      {jobs.map((job) => (
                        <SelectItem key={job.id} value={job.id}>
                          {job.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Vincule esta despesa a um projeto específico
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isRecurring"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Despesa Recorrente</FormLabel>
                    <FormDescription>
                      Marque se esta despesa se repete periodicamente
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {watchIsRecurring && (
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="recurrenceInterval"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Intervalo</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="recurrenceType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Período</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="days">Dias</SelectItem>
                          <SelectItem value="weeks">Semanas</SelectItem>
                          <SelectItem value="months">Meses</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {watchIsRecurring && (
              <FormField
                control={form.control}
                name="recurrenceEndDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Data Final de Recorrência (Opcional)</FormLabel>
                    <FormDescription>
                      Defina uma data para encerrar a recorrência automaticamente
                    </FormDescription>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              'w-full pl-3 text-left font-normal',
                              !field.value && 'text-muted-foreground',
                            )}
                          >
                            {field.value ? (
                              format(field.value, 'PPP', { locale: ptBR })
                            ) : (
                              <span>Nenhuma data (recorrência infinita)</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => {
                            const dueDate = form.getValues('dueDate')
                            if (dueDate) {
                              return date < dueDate
                            }
                            return date < new Date('1900-01-01')
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <DialogFooter>
              <Button type="submit">Salvar Alterações</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

