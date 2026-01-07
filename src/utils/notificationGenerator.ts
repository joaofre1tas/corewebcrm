import { Payment, Expense, Job, Task, Client } from '@/types'
import { format, parseISO, isBefore, addDays, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export interface NotificationToCreate {
  type: string
  title: string
  message: string
  entityType?: string
  entityId?: string
}

/**
 * Check for overdue payments and generate notifications
 */
export function checkOverduePayments(payments: Payment[]): NotificationToCreate[] {
  const notifications: NotificationToCreate[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  payments.forEach((payment) => {
    if (payment.status === 'pending' || payment.status === 'overdue') {
      const dueDate = parseISO(payment.dueDate)
      dueDate.setHours(0, 0, 0, 0)

      if (isBefore(dueDate, today)) {
        const daysOverdue = differenceInDays(today, dueDate)
        notifications.push({
          type: 'payment_overdue',
          title: 'Pagamento Vencido',
          message: `O pagamento "${payment.description || 'Cobrança Avulsa'}" de ${formatCurrency(payment.value)} está vencido há ${daysOverdue} dia(s)`,
          entityType: 'payment',
          entityId: payment.id,
        })
      }
    }
  })

  return notifications
}

/**
 * Check for overdue expenses and generate notifications
 */
export function checkOverdueExpenses(expenses: Expense[]): NotificationToCreate[] {
  const notifications: NotificationToCreate[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  expenses.forEach((expense) => {
    if (expense.status === 'pending' && expense.dueDate) {
      const dueDate = parseISO(expense.dueDate)
      dueDate.setHours(0, 0, 0, 0)

      if (isBefore(dueDate, today)) {
        const daysOverdue = differenceInDays(today, dueDate)
        notifications.push({
          type: 'expense_overdue',
          title: 'Despesa Vencida',
          message: `A despesa "${expense.name}" de ${formatCurrency(expense.value)} está vencida há ${daysOverdue} dia(s)`,
          entityType: 'expense',
          entityId: expense.id,
        })
      }
    }
  })

  return notifications
}

/**
 * Check for overdue jobs (delivery date passed and not delivered)
 */
export function checkOverdueJobs(jobs: Job[], clients: Client[]): NotificationToCreate[] {
  const notifications: NotificationToCreate[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  jobs.forEach((job) => {
    // Check if job is overdue: has deliveryDate, it passed, and status is not "Entregue" or "Cancelado"
    if (
      job.deliveryDate &&
      job.status !== 'Entregue' &&
      job.status !== 'Cancelado'
    ) {
      const deliveryDate = parseISO(job.deliveryDate)
      deliveryDate.setHours(0, 0, 0, 0)

      if (isBefore(deliveryDate, today)) {
        const daysOverdue = differenceInDays(today, deliveryDate)
        const client = clients.find((c) => c.id === job.clientId)
        const clientName = client ? client.name : 'Cliente Desconhecido'
        
        notifications.push({
          type: 'job_overdue',
          title: 'Projeto Atrasado',
          message: `O projeto "${job.title}" do cliente ${clientName} está atrasado há ${daysOverdue} dia(s). Data prevista: ${format(deliveryDate, 'dd/MM/yyyy', { locale: ptBR })}`,
          entityType: 'job',
          entityId: job.id,
        })
      }
    }
  })

  return notifications
}

/**
 * Check for contracts ending soon (30 days before)
 */
export function checkContractsEndingSoon(jobs: Job[]): NotificationToCreate[] {
  const notifications: NotificationToCreate[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const thirtyDaysFromNow = addDays(today, 30)

  jobs.forEach((job) => {
    if (job.type === 'Recorrente' && job.contractEndDate && job.status === 'Em Andamento') {
      const endDate = parseISO(job.contractEndDate)
      endDate.setHours(0, 0, 0, 0)

      if (isBefore(endDate, thirtyDaysFromNow) && !isBefore(endDate, today)) {
        const daysRemaining = differenceInDays(endDate, today)
        notifications.push({
          type: 'contract_ending',
          title: 'Contrato Terminando',
          message: `O contrato "${job.title}" termina em ${daysRemaining} dia(s)`,
          entityType: 'job',
          entityId: job.id,
        })
      }
    }
  })

  return notifications
}

/**
 * Check for tasks due today or overdue
 */
export function checkTasksDue(tasks: Task[]): NotificationToCreate[] {
  const notifications: NotificationToCreate[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  tasks.forEach((task) => {
    if (task.status === 'pending') {
      const dueDate = parseISO(task.dueDate)
      dueDate.setHours(0, 0, 0, 0)

      if (isBefore(dueDate, today) || dueDate.getTime() === today.getTime()) {
        const daysDiff = differenceInDays(today, dueDate)
        if (daysDiff === 0) {
          notifications.push({
            type: 'task_due',
            title: 'Tarefa Vencendo Hoje',
            message: `A tarefa "${task.title}" vence hoje`,
            entityType: 'task',
            entityId: task.id,
          })
        } else if (daysDiff > 0) {
          notifications.push({
            type: 'task_due',
            title: 'Tarefa Vencida',
            message: `A tarefa "${task.title}" está vencida há ${daysDiff} dia(s)`,
            entityType: 'task',
            entityId: task.id,
          })
        }
      }
    }
  })

  return notifications
}

/**
 * Generate notification for received payment
 */
export function createPaymentReceivedNotification(payment: Payment): NotificationToCreate {
  return {
    type: 'payment_received',
    title: 'Pagamento Recebido',
    message: `Pagamento de ${formatCurrency(payment.value)} foi recebido${payment.description ? `: ${payment.description}` : ''}`,
    entityType: 'payment',
    entityId: payment.id,
  }
}

/**
 * Helper function to format currency
 */
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

/**
 * Generate all notifications based on current data
 */
export function generateAllNotifications(
  payments: Payment[],
  expenses: Expense[],
  jobs: Job[],
  tasks: Task[],
  clients: Client[],
): NotificationToCreate[] {
  const notifications: NotificationToCreate[] = []

  notifications.push(...checkOverduePayments(payments))
  notifications.push(...checkOverdueExpenses(expenses))
  notifications.push(...checkOverdueJobs(jobs, clients))
  notifications.push(...checkContractsEndingSoon(jobs))
  notifications.push(...checkTasksDue(tasks))

  return notifications
}

