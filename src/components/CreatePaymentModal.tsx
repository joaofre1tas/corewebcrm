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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import useCRMStore from '@/stores/useCRMStore'
import { Plus, Loader2 } from 'lucide-react'
import { currencyMask, parseCurrency } from '@/lib/utils'

const paymentSchema = z.object({
  value: z.string().min(1, 'O valor é obrigatório').refine(
    (val) => {
      const num = parseFloat(val.replace(/[^\d,]/g, '').replace(',', '.'))
      return !isNaN(num) && num >= 5
    },
    { message: 'O valor mínimo é R$ 5,00' }
  ),
  billingType: z.enum(['BOLETO', 'PIX']),
  dueDate: z.string().min(1, 'Data de vencimento obrigatória'),
  description: z.string().optional(),
})

interface CreatePaymentModalProps {
  clientId: string
  trigger?: React.ReactNode
}

export function CreatePaymentModal({
  clientId,
  trigger,
}: CreatePaymentModalProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const { createPayment } = useCRMStore()

  const form = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      value: '0,00',
      billingType: 'PIX',
      dueDate: new Date().toISOString().split('T')[0],
      description: '',
    },
  })

  const onSubmit = async (values: z.infer<typeof paymentSchema>) => {
    setLoading(true)
    try {
      await createPayment({
        clientId,
        value: parseCurrency(values.value), // Converter string formatada para número
        billingType: values.billingType,
        dueDate: values.dueDate,
        description: values.description,
      })
      toast.success('Cobrança gerada com sucesso!')
      setOpen(false)
      form.reset()
    } catch (error: any) {
      console.error('Erro ao criar pagamento:', error)
      const errorMessage =
        error?.message || 'Erro desconhecido ao gerar cobrança'
      toast.error(`Erro ao gerar cobrança: ${errorMessage}`, {
        duration: 6000,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="mr-2 h-4 w-4" /> Nova Cobrança
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Nova Cobrança</DialogTitle>
          <DialogDescription>
            Gere uma nova cobrança integrada ao Asaas.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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

            <div className="grid grid-cols-2 gap-4">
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
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vencimento</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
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
                      placeholder="Descrição da cobrança..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {loading ? 'Gerando...' : 'Gerar Cobrança'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
