import jsPDF from 'jspdf'
import * as XLSX from 'xlsx'
import { Client, Payment, Expense, Job } from '@/types'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export type ExportFormat = 'pdf' | 'excel'
export type ExportType = 'clients' | 'payments' | 'expenses' | 'jobs' | 'financial-report'

export interface ExportOptions {
  format: ExportFormat
  type: ExportType
  dateRange?: {
    from: Date
    to: Date
  }
}

/**
 * Export clients to Excel
 */
export function exportClientsToExcel(clients: Client[]) {
  const data = clients.map((client) => ({
    Nome: client.name,
    Tipo: client.type,
    Status: client.status,
    Email: client.billing_email || '',
    'CPF/CNPJ': client.billing_cpf_cnpj || '',
    Telefone: client.billing_mobile_phone || '',
    Website: client.website || '',
    Instagram: client.instagram || '',
    'Data de Criação': format(parseISO(client.createdAt), 'dd/MM/yyyy', { locale: ptBR }),
  }))

  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Clientes')

  // Auto-size columns
  const maxWidth = 20
  const wscols = Object.keys(data[0] || {}).map(() => ({ wch: maxWidth }))
  worksheet['!cols'] = wscols

  XLSX.writeFile(workbook, `clientes_${format(new Date(), 'yyyy-MM-dd')}.xlsx`)
}

/**
 * Export payments to Excel
 */
export function exportPaymentsToExcel(payments: Payment[], clients: Client[]) {
  const data = payments.map((payment) => {
    const client = clients.find((c) => c.id === payment.clientId)
    return {
      Cliente: client?.name || 'Desconhecido',
      Descrição: payment.description || 'Cobrança Avulsa',
      Valor: payment.value,
      'Tipo de Cobrança': payment.billingType,
      'Data de Vencimento': format(parseISO(payment.dueDate), 'dd/MM/yyyy', { locale: ptBR }),
      Status: formatPaymentStatus(payment.status),
      'Data de Criação': payment.createdAt
        ? format(parseISO(payment.createdAt), 'dd/MM/yyyy', { locale: ptBR })
        : '',
    }
  })

  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Pagamentos')

  // Auto-size columns
  const maxWidth = 20
  const wscols = Object.keys(data[0] || {}).map(() => ({ wch: maxWidth }))
  worksheet['!cols'] = wscols

  XLSX.writeFile(workbook, `pagamentos_${format(new Date(), 'yyyy-MM-dd')}.xlsx`)
}

/**
 * Export expenses to Excel
 */
export function exportExpensesToExcel(expenses: Expense[]) {
  const data = expenses.map((expense) => ({
    Nome: expense.name,
    Descrição: expense.description,
    Valor: expense.value,
    Categoria: expense.category,
    'Método de Pagamento': expense.paymentMethod,
    Status: formatExpenseStatus(expense.status),
    Data: format(parseISO(expense.date), 'dd/MM/yyyy', { locale: ptBR }),
    'Data de Vencimento': expense.dueDate
      ? format(parseISO(expense.dueDate), 'dd/MM/yyyy', { locale: ptBR })
      : '',
    'Data de Pagamento': expense.paymentDate
      ? format(parseISO(expense.paymentDate), 'dd/MM/yyyy', { locale: ptBR })
      : '',
    'Data de Criação': format(parseISO(expense.createdAt), 'dd/MM/yyyy', { locale: ptBR }),
  }))

  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Despesas')

  // Auto-size columns
  const maxWidth = 20
  const wscols = Object.keys(data[0] || {}).map(() => ({ wch: maxWidth }))
  worksheet['!cols'] = wscols

  XLSX.writeFile(workbook, `despesas_${format(new Date(), 'yyyy-MM-dd')}.xlsx`)
}

/**
 * Export jobs to Excel
 */
export function exportJobsToExcel(jobs: Job[], clients: Client[]) {
  const data = jobs.map((job) => {
    const client = clients.find((c) => c.id === job.clientId)
    return {
      Título: job.title,
      Cliente: client?.name || 'Desconhecido',
      Tipo: job.type,
      Status: job.status,
      Valor: job.value,
      'Data de Início': format(parseISO(job.startDate), 'dd/MM/yyyy', { locale: ptBR }),
      'Data de Entrega': job.deliveryDate
        ? format(parseISO(job.deliveryDate), 'dd/MM/yyyy', { locale: ptBR })
        : '',
      'Data de Término do Contrato': job.contractEndDate
        ? format(parseISO(job.contractEndDate), 'dd/MM/yyyy', { locale: ptBR })
        : '',
      'Tipo de Pagamento': job.paymentType || '',
      'Tem Desconto': job.hasDiscount ? 'Sim' : 'Não',
      'Percentual de Desconto': job.discountPercent || 0,
      'Requer NF': job.requiresNf ? 'Sim' : 'Não',
      'Tipo de Cobrança': job.billingType || '',
      'Data de Criação': format(parseISO(job.createdAt), 'dd/MM/yyyy', { locale: ptBR }),
    }
  })

  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Projetos')

  // Auto-size columns
  const maxWidth = 20
  const wscols = Object.keys(data[0] || {}).map(() => ({ wch: maxWidth }))
  worksheet['!cols'] = wscols

  XLSX.writeFile(workbook, `projetos_${format(new Date(), 'yyyy-MM-dd')}.xlsx`)
}

/**
 * Export financial report to PDF
 */
export function exportFinancialReportToPDF(
  payments: Payment[],
  expenses: Expense[],
  dateRange?: { from: Date; to: Date },
) {
  const doc = new jsPDF()

  // Header
  doc.setFontSize(20)
  doc.text('Relatório Financeiro', 14, 20)
  doc.setFontSize(12)
  doc.setTextColor(100, 100, 100)
  if (dateRange) {
    doc.text(
      `Período: ${format(dateRange.from, 'dd/MM/yyyy', { locale: ptBR })} - ${format(dateRange.to, 'dd/MM/yyyy', { locale: ptBR })}`,
      14,
      30,
    )
  } else {
    doc.text(`Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm', { locale: ptBR })}`, 14, 30)
  }

  let yPos = 45

  // Filter by date range if provided
  const filteredPayments = dateRange
    ? payments.filter((p) => {
        const dueDate = parseISO(p.dueDate)
        return dueDate >= dateRange.from && dueDate <= dateRange.to
      })
    : payments

  const filteredExpenses = dateRange
    ? expenses.filter((e) => {
        const expenseDate = parseISO(e.date)
        return expenseDate >= dateRange.from && expenseDate <= dateRange.to
      })
    : expenses

  // Summary
  doc.setFontSize(16)
  doc.setTextColor(0, 0, 0)
  doc.text('Resumo', 14, yPos)
  yPos += 10

  doc.setFontSize(11)
  const totalRevenue = filteredPayments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.value, 0)
  const totalExpenses = filteredExpenses
    .filter((e) => e.status === 'paid')
    .reduce((sum, e) => sum + e.value, 0)
  const profit = totalRevenue - totalExpenses

  doc.text(`Receita Total: ${formatCurrency(totalRevenue)}`, 14, yPos)
  yPos += 7
  doc.text(`Despesas Totais: ${formatCurrency(totalExpenses)}`, 14, yPos)
  yPos += 7
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text(`Lucro: ${formatCurrency(profit)}`, 14, yPos)
  yPos += 15

  // Payments section
  if (filteredPayments.length > 0) {
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(0, 0, 0)
    doc.text('Pagamentos', 14, yPos)
    yPos += 8

    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 100, 100)

    filteredPayments.slice(0, 20).forEach((payment) => {
      if (yPos > 270) {
        doc.addPage()
        yPos = 20
      }

      const description = payment.description || 'Cobrança Avulsa'
      const truncatedDesc = description.length > 40 ? description.substring(0, 37) + '...' : description

      doc.text(truncatedDesc, 14, yPos)
      doc.text(formatCurrency(payment.value), 120, yPos)
      doc.text(formatPaymentStatus(payment.status), 160, yPos)
      yPos += 6
    })

    if (filteredPayments.length > 20) {
      yPos += 5
      doc.text(`... e mais ${filteredPayments.length - 20} pagamento(s)`, 14, yPos)
      yPos += 10
    } else {
      yPos += 5
    }
  }

  // Expenses section
  if (filteredExpenses.length > 0) {
    if (yPos > 250) {
      doc.addPage()
      yPos = 20
    }

    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(0, 0, 0)
    doc.text('Despesas', 14, yPos)
    yPos += 8

    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 100, 100)

    filteredExpenses.slice(0, 20).forEach((expense) => {
      if (yPos > 270) {
        doc.addPage()
        yPos = 20
      }

      const truncatedName = expense.name.length > 40 ? expense.name.substring(0, 37) + '...' : expense.name

      doc.text(truncatedName, 14, yPos)
      doc.text(formatCurrency(expense.value), 120, yPos)
      doc.text(formatExpenseStatus(expense.status), 160, yPos)
      yPos += 6
    })

    if (filteredExpenses.length > 20) {
      yPos += 5
      doc.text(`... e mais ${filteredExpenses.length - 20} despesa(s)`, 14, yPos)
    }
  }

  doc.save(`relatorio_financeiro_${format(new Date(), 'yyyy-MM-dd')}.pdf`)
}

/**
 * Helper functions
 */
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

function formatPaymentStatus(status: string): string {
  const statusMap: Record<string, string> = {
    pending: 'Pendente',
    paid: 'Pago',
    overdue: 'Vencido',
    canceled: 'Cancelado',
  }
  return statusMap[status] || status
}

function formatExpenseStatus(status: string): string {
  const statusMap: Record<string, string> = {
    paid: 'Paga',
    pending: 'Pendente',
    overdue: 'Vencida',
  }
  return statusMap[status] || status
}

