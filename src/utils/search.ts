import { Client, Job, Payment, Expense, Task } from '@/types'

export interface SearchResult {
  type: 'client' | 'job' | 'payment' | 'expense' | 'task'
  id: string
  title: string
  subtitle: string
  entity: Client | Job | Payment | Expense | Task
}

export interface SearchResults {
  clients: SearchResult[]
  jobs: SearchResult[]
  payments: SearchResult[]
  expenses: SearchResult[]
  tasks: SearchResult[]
  total: number
}

/**
 * Search across all entities in the CRM
 */
export function searchAll(
  query: string,
  clients: Client[],
  jobs: Job[],
  payments: Payment[],
  expenses: Expense[],
  tasks: Task[],
): SearchResults {
  if (!query || query.trim().length === 0) {
    return {
      clients: [],
      jobs: [],
      payments: [],
      expenses: [],
      tasks: [],
      total: 0,
    }
  }

  const searchTerm = query.toLowerCase().trim()
  const results: SearchResults = {
    clients: [],
    jobs: [],
    payments: [],
    expenses: [],
    tasks: [],
    total: 0,
  }

  // Search clients
  clients.forEach((client) => {
    const matches =
      client.name.toLowerCase().includes(searchTerm) ||
      client.billing_email?.toLowerCase().includes(searchTerm) ||
      client.billing_cpf_cnpj?.toLowerCase().includes(searchTerm) ||
      client.website?.toLowerCase().includes(searchTerm) ||
      client.instagram?.toLowerCase().includes(searchTerm)

    if (matches) {
      results.clients.push({
        type: 'client',
        id: client.id,
        title: client.name,
        subtitle: `${client.type} • ${client.status}`,
        entity: client,
      })
    }
  })

  // Search jobs
  jobs.forEach((job) => {
    const client = clients.find((c) => c.id === job.clientId)
    const matches =
      job.title.toLowerCase().includes(searchTerm) ||
      client?.name.toLowerCase().includes(searchTerm) ||
      job.type.toLowerCase().includes(searchTerm) ||
      job.status.toLowerCase().includes(searchTerm)

    if (matches) {
      results.jobs.push({
        type: 'job',
        id: job.id,
        title: job.title,
        subtitle: `${client?.name || 'Cliente desconhecido'} • ${job.status}`,
        entity: job,
      })
    }
  })

  // Search payments
  payments.forEach((payment) => {
    const client = clients.find((c) => c.id === payment.clientId)
    const matches =
      payment.description?.toLowerCase().includes(searchTerm) ||
      client?.name.toLowerCase().includes(searchTerm) ||
      payment.status.toLowerCase().includes(searchTerm) ||
      payment.billingType.toLowerCase().includes(searchTerm) ||
      payment.value.toString().includes(searchTerm)

    if (matches) {
      results.payments.push({
        type: 'payment',
        id: payment.id,
        title: payment.description || `Cobrança de ${formatCurrency(payment.value)}`,
        subtitle: `${client?.name || 'Cliente desconhecido'} • ${formatCurrency(payment.value)} • ${formatPaymentStatus(payment.status)}`,
        entity: payment,
      })
    }
  })

  // Search expenses
  expenses.forEach((expense) => {
    const matches =
      expense.name.toLowerCase().includes(searchTerm) ||
      expense.description.toLowerCase().includes(searchTerm) ||
      expense.category.toLowerCase().includes(searchTerm) ||
      expense.status.toLowerCase().includes(searchTerm) ||
      expense.value.toString().includes(searchTerm)

    if (matches) {
      results.expenses.push({
        type: 'expense',
        id: expense.id,
        title: expense.name,
        subtitle: `${expense.category} • ${formatCurrency(expense.value)} • ${formatExpenseStatus(expense.status)}`,
        entity: expense,
      })
    }
  })

  // Search tasks
  tasks.forEach((task) => {
    const client = clients.find((c) => c.id === task.clientId)
    const matches =
      task.title.toLowerCase().includes(searchTerm) ||
      task.description?.toLowerCase().includes(searchTerm) ||
      client?.name.toLowerCase().includes(searchTerm) ||
      task.status.toLowerCase().includes(searchTerm)

    if (matches) {
      results.tasks.push({
        type: 'task',
        id: task.id,
        title: task.title,
        subtitle: `${client?.name || 'Cliente desconhecido'} • ${formatTaskStatus(task.status)}`,
        entity: task,
      })
    }
  })

  // Limit results per category (max 5 each)
  results.clients = results.clients.slice(0, 5)
  results.jobs = results.jobs.slice(0, 5)
  results.payments = results.payments.slice(0, 5)
  results.expenses = results.expenses.slice(0, 5)
  results.tasks = results.tasks.slice(0, 5)

  results.total =
    results.clients.length +
    results.jobs.length +
    results.payments.length +
    results.expenses.length +
    results.tasks.length

  return results
}

/**
 * Highlight search term in text
 */
export function highlightSearchTerm(text: string, searchTerm: string): string {
  if (!searchTerm) return text

  const regex = new RegExp(`(${searchTerm})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}

/**
 * Format currency
 */
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

/**
 * Format payment status
 */
function formatPaymentStatus(status: string): string {
  const statusMap: Record<string, string> = {
    pending: 'Pendente',
    paid: 'Pago',
    overdue: 'Vencido',
    canceled: 'Cancelado',
  }
  return statusMap[status] || status
}

/**
 * Format expense status
 */
function formatExpenseStatus(status: string): string {
  const statusMap: Record<string, string> = {
    paid: 'Paga',
    pending: 'Pendente',
    overdue: 'Vencida',
  }
  return statusMap[status] || status
}

/**
 * Format task status
 */
function formatTaskStatus(status: string): string {
  const statusMap: Record<string, string> = {
    pending: 'Pendente',
    completed: 'Concluída',
    archived: 'Arquivada',
  }
  return statusMap[status] || status
}


