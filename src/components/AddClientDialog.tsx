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
import useCRMStore from '@/stores/useCRMStore'
import { toast } from 'sonner'
import { Plus, Loader2 } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { whatsappMask, cpfCnpjMask, mobilePhoneMask } from '@/lib/utils'

const clientSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  website: z.string().optional().or(z.literal('')),
  instagram: z.string().optional().or(z.literal('')),
  whatsapp: z.string().optional().or(z.literal('')),
  responsible_name: z.string().optional().or(z.literal('')),
  visual_id_link: z.string().optional().or(z.literal('')),
  general_drive_link: z.string().optional().or(z.literal('')),
  access_doc_link: z.string().optional().or(z.literal('')),
  type: z.enum(['Recorrente', 'Pontual', 'Híbrido']),
  status: z.enum(['Ativo', 'Pausado', 'Encerrado']),
  billing_cpf_cnpj: z.string().optional().or(z.literal('')),
  billing_email: z
    .string()
    .email('E-mail inválido')
    .optional()
    .or(z.literal('')),
  billing_mobile_phone: z.string().optional().or(z.literal('')),
})

export function AddClientDialog({ trigger }: { trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { addClient, syncClientToAsaas } = useCRMStore()

  const form = useForm<z.infer<typeof clientSchema>>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: '',
      website: '',
      instagram: '',
      whatsapp: '',
      responsible_name: '',
      visual_id_link: '',
      general_drive_link: '',
      access_doc_link: '',
      type: 'Pontual',
      status: 'Ativo',
      billing_cpf_cnpj: '',
      billing_email: '',
      billing_mobile_phone: '',
    },
  })

  const onSubmit = async (values: z.infer<typeof clientSchema>) => {
    setIsSubmitting(true)
    try {
      const newClient = await addClient({
        ...values,
        website: values.website || '',
        instagram: values.instagram || '',
        whatsapp: values.whatsapp || '',
        responsible_name: values.responsible_name || '',
        visual_id_link: values.visual_id_link || '',
        general_drive_link: values.general_drive_link || '',
        access_doc_link: values.access_doc_link || '',
        billing_cpf_cnpj: values.billing_cpf_cnpj || '',
        billing_email: values.billing_email || '',
        billing_mobile_phone: values.billing_mobile_phone || '',
      })

      if (newClient) {
        // Automatically try to sync with Asaas
        try {
          await syncClientToAsaas(newClient.id)
          toast.success('Cliente adicionado e sincronizado com Asaas!')
        } catch (syncError: any) {
          console.error('Asaas sync error:', syncError)
          const errorMessage =
            syncError?.message ||
            'Erro desconhecido ao sincronizar com Asaas'
          toast.warning(
            `Cliente salvo, mas houve um erro ao sincronizar com Asaas: ${errorMessage}`,
            {
              duration: 5000,
            },
          )
        }
      }

      setOpen(false)
      form.reset()
    } catch (error: any) {
      console.error(error)
      const errorMessage =
        error?.message || 'Erro desconhecido ao adicionar cliente'
      toast.error(`Erro ao adicionar cliente: ${errorMessage}`, {
        duration: 5000,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="mr-2 h-4 w-4" /> Adicionar Cliente
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo Cliente</DialogTitle>
          <DialogDescription>
            Adicione um novo cliente e seus dados de cobrança.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome do Cliente</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Studio Criativo" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="responsible_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome do Responsável</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: João Silva" {...field} />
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
                        <SelectItem value="Recorrente">Recorrente</SelectItem>
                        <SelectItem value="Pontual">Pontual</SelectItem>
                        <SelectItem value="Híbrido">Híbrido</SelectItem>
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
                        <SelectItem value="Ativo">Ativo</SelectItem>
                        <SelectItem value="Pausado">Pausado</SelectItem>
                        <SelectItem value="Encerrado">Encerrado</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator className="my-2" />
            <h4 className="text-sm font-medium">Dados de Cobrança (Asaas)</h4>

            <FormField
              control={form.control}
              name="billing_cpf_cnpj"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CPF / CNPJ</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="000.000.000-00 ou 00.000.000/0000-00"
                      {...field}
                      onChange={(e) => {
                        const masked = cpfCnpjMask(e.target.value)
                        field.onChange(masked)
                      }}
                      onBlur={field.onBlur}
                      maxLength={18}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="billing_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>E-mail de Cobrança</FormLabel>
                    <FormControl>
                      <Input placeholder="financeiro@empresa.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="billing_mobile_phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Celular</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="(00) 00000-0000"
                        {...field}
                        onChange={(e) => {
                          const masked = mobilePhoneMask(e.target.value)
                          field.onChange(masked)
                        }}
                        onBlur={field.onBlur}
                        maxLength={15}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator className="my-2" />
            <h4 className="text-sm font-medium">Links e Redes</h4>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Site</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="instagram"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instagram</FormLabel>
                    <FormControl>
                      <Input placeholder="@usuario" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="whatsapp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>WhatsApp</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="(99) 99999-9999"
                      {...field}
                      onChange={(e) => {
                        const masked = whatsappMask(e.target.value)
                        field.onChange(masked)
                      }}
                      onBlur={field.onBlur}
                      maxLength={15}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="visual_id_link"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Link Identidade Visual</FormLabel>
                  <FormControl>
                    <Input placeholder="Google Drive / Dropbox" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="general_drive_link"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Link Drive Geral</FormLabel>
                  <FormControl>
                    <Input placeholder="Google Drive / Dropbox" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="access_doc_link"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Link Doc. de Acessos</FormLabel>
                  <FormControl>
                    <Input placeholder="Google Docs / Notion" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Salvar Cliente
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
