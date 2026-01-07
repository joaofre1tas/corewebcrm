import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Calendar as CalendarIcon } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { cn, currencyMask, parseCurrency, formatCurrency } from '@/lib/utils'
import useCRMStore from '@/stores/useCRMStore'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'

const jobSchema = z
  .object({
    clientId: z.string().min(1, 'Selecione um cliente'),
    title: z.string().min(2, 'O título é obrigatório'),
    type: z.enum(['Recorrente', 'Pontual']),
    status: z.enum(['Em Andamento', 'Entregue', 'Cancelado']),
    value: z.string().min(1, 'O valor é obrigatório').refine(
      (val) => {
        const num = parseFloat(val.replace(/[^\d,]/g, '').replace(',', '.'))
        return !isNaN(num) && num > 0
      },
      { message: 'O valor deve ser maior que zero' }
    ),
    startDate: z.string().min(1, 'Data de início obrigatória'),
    deliveryDate: z.string({ required_error: 'Data de entrega prevista é obrigatória' }).min(1, 'Data de entrega prevista é obrigatória'),
    contractEndDate: z.string().optional(),
    paymentType: z.enum(['À vista', '1+1']),
    hasDiscount: z.boolean(),
    discountPercent: z.coerce.number().optional(),
    contractLink: z.string().optional(),
    requiresNf: z.boolean().default(false),
    billingType: z.enum(['PIX', 'BOLETO']).default('PIX'),
    finePercentage: z.coerce.number().min(0).max(100).optional(),
    interestPercentage: z.coerce.number().min(0).max(10).optional(),
    description: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.type === 'Recorrente' && !data.contractEndDate) {
        return false
      }
      return true
    },
    {
      message: 'Data de fim do contrato é obrigatória para projetos recorrentes',
      path: ['contractEndDate'],
    },
  )
  .refine(
    (data) => {
      if (data.contractEndDate && data.startDate) {
        const start = new Date(data.startDate)
        const end = new Date(data.contractEndDate)
        return end > start
      }
      return true
    },
    {
      message: 'Data de fim do contrato deve ser posterior à data de início',
      path: ['contractEndDate'],
    },
  )

export function AddJobDialog({
  trigger,
  defaultClientId,
}: {
  trigger?: React.ReactNode
  defaultClientId?: string
}) {
  const [open, setOpen] = useState(false)
  const { clients, addJob } = useCRMStore()

  const form = useForm<z.infer<typeof jobSchema>>({
    resolver: zodResolver(jobSchema),
    defaultValues: {
      clientId: defaultClientId || '',
      title: '',
      type: 'Pontual',
      status: 'Em Andamento',
      value: '0,00',
      startDate: new Date().toISOString().split('T')[0],
      deliveryDate: '',
      contractEndDate: '',
      paymentType: 'À vista',
      hasDiscount: false,
      discountPercent: 0,
      contractLink: '',
      requiresNf: false,
      billingType: 'PIX',
      finePercentage: undefined,
      interestPercentage: undefined,
      description: '',
    },
  })

  const watchType = form.watch('type')
  const watchHasDiscount = form.watch('hasDiscount')

  const onSubmit = async (values: z.infer<typeof jobSchema>) => {
    try {
      await addJob({
        ...values,
        value: parseCurrency(values.value), // Converter string formatada para número
        startDate: new Date(values.startDate).toISOString(),
        deliveryDate: values.deliveryDate
          ? new Date(values.deliveryDate).toISOString()
          : undefined,
        contractEndDate: values.contractEndDate
          ? new Date(values.contractEndDate).toISOString()
          : undefined,
        contractLink: values.contractLink || '',
        description: values.description || null,
      })
      toast.success('Projeto adicionado com sucesso!')
      setOpen(false)
      form.reset()
    } catch (error: any) {
      console.error('Erro ao adicionar projeto:', error)
      const errorMessage = error?.message || 'Erro desconhecido ao adicionar projeto'
      toast.error(`Erro ao adicionar projeto: ${errorMessage}`, {
        duration: 6000,
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="mr-2 h-4 w-4" /> Novo Projeto
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo Projeto</DialogTitle>
          <DialogDescription>
            Crie um novo contrato ou serviço para um cliente.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="clientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cliente</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    disabled={!!defaultClientId}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o Cliente" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título do Projeto</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Criação de Site" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Descreva o projeto, requisitos, observações..."
                      className="min-h-[100px]"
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
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo</FormLabel>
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
                        <SelectItem value="Recorrente">
                          Recorrente (MRR)
                        </SelectItem>
                        <SelectItem value="Pontual">Pontual</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
                        <SelectItem value="Em Andamento">
                          Em Andamento
                        </SelectItem>
                        <SelectItem value="Entregue">Entregue</SelectItem>
                        <SelectItem value="Cancelado">Cancelado</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Data de Início</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={'outline'}
                            className={cn(
                              'w-full pl-3 text-left font-normal hover:bg-muted hover:text-foreground',
                              !field.value && 'text-muted-foreground',
                            )}
                          >
                            {field.value ? (
                              format(new Date(field.value), 'PPP', { locale: ptBR })
                            ) : (
                              <span>Selecione uma data</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value ? new Date(field.value) : undefined}
                          onSelect={(date) => {
                            field.onChange(date ? date.toISOString().split('T')[0] : '')
                          }}
                          disabled={(date) => date < new Date('1900-01-01')}
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="deliveryDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Data de Entrega Prevista</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={'outline'}
                            className={cn(
                              'w-full pl-3 text-left font-normal hover:bg-muted hover:text-foreground',
                              !field.value && 'text-muted-foreground',
                            )}
                          >
                            {field.value ? (
                              format(new Date(field.value), 'PPP', { locale: ptBR })
                            ) : (
                              <span>Selecione uma data</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value ? new Date(field.value) : undefined}
                          onSelect={(date) => {
                            field.onChange(date ? date.toISOString().split('T')[0] : '')
                          }}
                          disabled={(date) => date < new Date('1900-01-01')}
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {watchType === 'Recorrente' && (
                <FormField
                  control={form.control}
                  name="contractEndDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Data de Fim do Contrato</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={'outline'}
                              className={cn(
                                'w-full pl-3 text-left font-normal hover:bg-muted hover:text-foreground',
                                !field.value && 'text-muted-foreground',
                              )}
                            >
                              {field.value ? (
                                format(new Date(field.value), 'PPP', { locale: ptBR })
                              ) : (
                                <span>Selecione uma data</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value ? new Date(field.value) : undefined}
                            onSelect={(date) => {
                              field.onChange(date ? date.toISOString().split('T')[0] : '')
                            }}
                            disabled={(date) => date < new Date('1900-01-01')}
                          />
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Data final do contrato de assinatura
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="value"
              render={({ field }) => (
                    <FormItem>
                    <FormLabel>Valor do Contrato (R$)</FormLabel>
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
              {watchType === 'Pontual' && (
                <FormField
                  control={form.control}
                  name="paymentType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Regra de Pagamento</FormLabel>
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
                          <SelectItem value="À vista">À vista</SelectItem>
                          <SelectItem value="1+1">
                            1+1 (50% Entrada / 50% Entrega)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <FormField
              control={form.control}
              name="hasDiscount"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Possui Desconto?</FormLabel>
                    <FormDescription>
                      Aplicar desconto ao valor total.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />

            {watchHasDiscount && (
              <FormField
                control={form.control}
                name="discountPercent"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Percentual de Desconto (%)</FormLabel>
                    <FormControl>
                      <Input type="number" max="100" min="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="finePercentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Multa por Atraso (%)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="2.0"
                        {...field}
                        value={field.value || ''}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                        min={0}
                        max={100}
                        step="0.1"
                      />
                    </FormControl>
                    <FormDescription>
                      Percentual de multa aplicado quando o pagamento estiver atrasado
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="interestPercentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Juros ao Dia (%)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0.033"
                        {...field}
                        value={field.value || ''}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                        min={0}
                        max={10}
                        step="0.001"
                      />
                    </FormControl>
                    <FormDescription>
                      Percentual de juros aplicado por dia de atraso
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="contractLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Link do Contrato</FormLabel>
                  <FormControl>
                    <Input placeholder="URL do contrato assinado" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="border-t pt-4 space-y-4">
              <h4 className="text-sm font-medium">Configurações Financeiras</h4>

              <FormField
                control={form.control}
                name="requiresNf"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Precisa de Nota Fiscal?</FormLabel>
                      <FormDescription>
                        Se marcado, deduz 6% visualmente para calcular lucro real
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="billingType"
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
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Forma de pagamento para as cobranças geradas
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button type="submit">Salvar Projeto</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
