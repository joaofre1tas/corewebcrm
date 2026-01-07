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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DateRangePicker } from '@/components/DateRangePicker'
import { DateRange } from 'react-day-picker'
import { Download } from 'lucide-react'
import { ExportFormat, ExportType, exportClientsToExcel, exportPaymentsToExcel, exportExpensesToExcel, exportJobsToExcel, exportFinancialReportToPDF } from '@/utils/export'
import { Client, Payment, Expense, Job } from '@/types'
import { toast } from 'sonner'

interface ExportDialogProps {
  trigger?: React.ReactNode
  type?: ExportType
  clients?: Client[]
  payments?: Payment[]
  expenses?: Expense[]
  jobs?: Job[]
  defaultFormat?: ExportFormat
}

export function ExportDialog({
  trigger,
  type: defaultType,
  clients = [],
  payments = [],
  expenses = [],
  jobs = [],
  defaultFormat = 'excel',
}: ExportDialogProps) {
  const [open, setOpen] = useState(false)
  const [exportType, setExportType] = useState<ExportType>(defaultType || 'clients')
  const [format, setFormat] = useState<ExportFormat>(defaultFormat)
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined)

  const handleExport = () => {
    try {
      if (exportType === 'clients') {
        if (format === 'excel') {
          exportClientsToExcel(clients)
          toast.success('Clientes exportados com sucesso!')
        } else {
          toast.error('Exportação de clientes em PDF ainda não está disponível')
        }
      } else if (exportType === 'payments') {
        if (format === 'excel') {
          exportPaymentsToExcel(payments, clients)
          toast.success('Pagamentos exportados com sucesso!')
        } else {
          toast.error('Exportação de pagamentos em PDF ainda não está disponível')
        }
      } else if (exportType === 'expenses') {
        if (format === 'excel') {
          exportExpensesToExcel(expenses)
          toast.success('Despesas exportadas com sucesso!')
        } else {
          toast.error('Exportação de despesas em PDF ainda não está disponível')
        }
      } else if (exportType === 'jobs') {
        if (format === 'excel') {
          exportJobsToExcel(jobs, clients)
          toast.success('Projetos exportados com sucesso!')
        } else {
          toast.error('Exportação de projetos em PDF ainda não está disponível')
        }
      } else if (exportType === 'financial-report') {
        if (format === 'pdf') {
          exportFinancialReportToPDF(payments, expenses, dateRange?.from && dateRange?.to ? { from: dateRange.from, to: dateRange.to } : undefined)
          toast.success('Relatório financeiro exportado com sucesso!')
        } else {
          toast.error('Relatório financeiro está disponível apenas em PDF')
        }
      }
      setOpen(false)
    } catch (error) {
      console.error('Error exporting:', error)
      toast.error('Erro ao exportar dados. Tente novamente.')
    }
  }

  const showDateRange = exportType === 'financial-report' || exportType === 'payments' || exportType === 'expenses'

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Exportar Dados</DialogTitle>
          <DialogDescription>
            Selecione o tipo de exportação e o formato desejado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="export-type">Tipo de Exportação</Label>
            <Select value={exportType} onValueChange={(value) => setExportType(value as ExportType)}>
              <SelectTrigger id="export-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="clients">Clientes</SelectItem>
                <SelectItem value="payments">Pagamentos</SelectItem>
                <SelectItem value="expenses">Despesas</SelectItem>
                <SelectItem value="jobs">Projetos</SelectItem>
                <SelectItem value="financial-report">Relatório Financeiro</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="export-format">Formato</Label>
            <Select
              value={format}
              onValueChange={(value) => setFormat(value as ExportFormat)}
              disabled={exportType === 'financial-report'}
            >
              <SelectTrigger id="export-format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="excel">Excel (.xlsx)</SelectItem>
                <SelectItem value="pdf">PDF (.pdf)</SelectItem>
              </SelectContent>
            </Select>
            {exportType === 'financial-report' && (
              <p className="text-xs text-muted-foreground">
                Relatório financeiro está disponível apenas em PDF
              </p>
            )}
          </div>

          {showDateRange && (
            <div className="space-y-2">
              <Label>Período (Opcional)</Label>
              <DateRangePicker
                dateRange={dateRange}
                onDateRangeChange={setDateRange}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


