/* General utility functions (exposes cn) */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merges multiple class names into a single string
 * @param inputs - Array of class names
 * @returns Merged class names
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Format currency to Brazilian format (1.234,56)
export function formatCurrency(value: number | string): string {
  const numValue = typeof value === 'string' ? parseFloat(value.replace(/[^\d,]/g, '').replace(',', '.')) : value
  if (isNaN(numValue)) return '0,00'
  
  return numValue.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

// Parse currency from Brazilian format to number
export function parseCurrency(value: string): number {
  const cleaned = value.replace(/[^\d,]/g, '').replace(',', '.')
  const parsed = parseFloat(cleaned)
  return isNaN(parsed) ? 0 : parsed
}

// Mask input for currency (only numbers, format as user types)
export function currencyMask(value: string): string {
  // Remove tudo que não é número
  const numbers = value.replace(/\D/g, '')
  
  if (numbers === '') return ''
  
  // Converte para número e divide por 100 para ter centavos
  const amount = parseInt(numbers, 10) / 100
  
  // Formata com separadores brasileiros
  return amount.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

// Mask input for WhatsApp (format: (99) 99999-9999)
export function whatsappMask(value: string): string {
  // Remove tudo que não é número
  const numbers = value.replace(/\D/g, '')
  
  if (numbers === '') return ''
  
  // Aplica a máscara (99) 99999-9999
  if (numbers.length <= 2) {
    return `(${numbers}`
  } else if (numbers.length <= 7) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`
  } else {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`
  }
}

// Extract only numbers from WhatsApp (for link generation)
export function extractWhatsAppNumbers(whatsapp: string): string {
  return whatsapp.replace(/\D/g, '')
}

// Mask input for CPF/CNPJ
export function cpfCnpjMask(value: string): string {
  // Remove tudo que não é número
  const numbers = value.replace(/\D/g, '')
  
  if (numbers === '') return ''
  
  // CPF: 11 dígitos (000.000.000-00)
  if (numbers.length <= 11) {
    if (numbers.length <= 3) {
      return numbers
    } else if (numbers.length <= 6) {
      return `${numbers.slice(0, 3)}.${numbers.slice(3)}`
    } else if (numbers.length <= 9) {
      return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`
    } else {
      return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`
    }
  } else {
    // CNPJ: 14 dígitos (00.000.000/0000-00)
    if (numbers.length <= 2) {
      return numbers
    } else if (numbers.length <= 5) {
      return `${numbers.slice(0, 2)}.${numbers.slice(2)}`
    } else if (numbers.length <= 8) {
      return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5)}`
    } else if (numbers.length <= 12) {
      return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8)}`
    } else {
      return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8, 12)}-${numbers.slice(12, 14)}`
    }
  }
}

// Mask input for mobile phone (format: (00) 00000-0000)
export function mobilePhoneMask(value: string): string {
  // Remove tudo que não é número
  const numbers = value.replace(/\D/g, '')
  
  if (numbers === '') return ''
  
  // Aplica a máscara (00) 00000-0000
  if (numbers.length <= 2) {
    return `(${numbers}`
  } else if (numbers.length <= 7) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`
  } else {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`
  }
}

// Add any other utility functions here

import { Payment, Expense, Job } from '@/types'
import { startOfMonth, endOfMonth, eachMonthOfInterval, format, parseISO, isWithinInterval, addMonths, subMonths, startOfDay, endOfDay } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/**
 * Groups payments by month based on dueDate
 */
export function groupPaymentsByMonth(
  payments: Payment[],
  startDate: Date,
  endDate: Date,
): Record<string, number> {
  const grouped: Record<string, number> = {}
  
  payments.forEach((payment) => {
    const paymentDate = parseISO(payment.dueDate)
    if (isWithinInterval(paymentDate, { start: startDate, end: endDate })) {
      const monthKey = format(paymentDate, 'yyyy-MM')
      grouped[monthKey] = (grouped[monthKey] || 0) + payment.value
    }
  })
  
  return grouped
}

/**
 * Groups expenses by month based on dueDate or paymentDate
 */
export function groupExpensesByMonth(
  expenses: Expense[],
  startDate: Date,
  endDate: Date,
): Record<string, number> {
  const grouped: Record<string, number> = {}
  
  expenses.forEach((expense) => {
    const expenseDate = expense.dueDate 
      ? parseISO(expense.dueDate)
      : expense.paymentDate 
        ? parseISO(expense.paymentDate)
        : parseISO(expense.date)
    
    if (isWithinInterval(expenseDate, { start: startDate, end: endDate })) {
      const monthKey = format(expenseDate, 'yyyy-MM')
      grouped[monthKey] = (grouped[monthKey] || 0) + expense.value
    }
  })
  
  return grouped
}

/**
 * Calculates forecast data for future months
 */
export function calculateCashFlowForecast(
  payments: Payment[],
  expenses: Expense[],
  jobs: Job[],
  months: number,
): Array<{ month: string; revenue: number; expenses: number; balance: number }> {
  const today = new Date()
  const forecast: Array<{ month: string; revenue: number; expenses: number; balance: number }> = []
  
  for (let i = 0; i < months; i++) {
    const monthDate = addMonths(today, i)
    const monthStart = startOfMonth(monthDate)
    const monthEnd = endOfMonth(monthDate)
    const monthKey = format(monthDate, 'MMM yyyy', { locale: ptBR })
    
    // Calculate revenue from pending payments
    let revenue = 0
    payments
      .filter((p) => p.status === 'pending' || p.status === 'overdue')
      .forEach((payment) => {
        const paymentDate = parseISO(payment.dueDate)
        if (isWithinInterval(paymentDate, { start: monthStart, end: monthEnd })) {
          revenue += payment.value
        }
      })
    
    // Calculate revenue from recurring subscriptions
    jobs
      .filter((job) => job.type === 'Recorrente' && job.contractEndDate)
      .forEach((job) => {
        const endDate = parseISO(job.contractEndDate!)
        const jobStart = parseISO(job.startDate)
        
        // Only include if month is before or equal to end date
        if (monthDate <= endDate) {
          // Check if this month should have a payment (monthly subscription)
          const monthsSinceStart = 
            (monthDate.getFullYear() - jobStart.getFullYear()) * 12 +
            (monthDate.getMonth() - jobStart.getMonth())
          
          // Include if it's a valid month for this subscription
          if (monthsSinceStart >= 0) {
            revenue += job.value || 0
          }
        }
      })
    
    // Calculate expenses from pending/overdue expenses
    const monthExpenses = expenses
      .filter((e) => e.status === 'pending' || e.status === 'overdue')
      .reduce((sum, expense) => {
        const expenseDate = expense.dueDate ? parseISO(expense.dueDate) : parseISO(expense.date)
        if (isWithinInterval(expenseDate, { start: monthStart, end: monthEnd })) {
          return sum + expense.value
        }
        return sum
      }, 0)
    
    forecast.push({
      month: monthKey,
      revenue,
      expenses: monthExpenses,
      balance: revenue - monthExpenses,
    })
  }
  
  return forecast
}

/**
 * Groups clients by total revenue
 */
export function groupClientsByRevenue(
  payments: Payment[],
  clients: Array<{ id: string; name: string }>,
): Array<{ clientId: string; clientName: string; total: number }> {
  const grouped: Record<string, number> = {}
  
  payments.forEach((payment) => {
    if (payment.status === 'paid') {
      grouped[payment.clientId] = (grouped[payment.clientId] || 0) + payment.value
    }
  })
  
  return Object.entries(grouped)
    .map(([clientId, total]) => {
      const client = clients.find((c) => c.id === clientId)
      return {
        clientId,
        clientName: client?.name || 'Cliente Desconhecido',
        total,
      }
    })
    .sort((a, b) => b.total - a.total)
}

/**
 * Groups expenses by category
 */
export function groupExpensesByCategory(
  expenses: Expense[],
  statusFilter?: 'paid' | 'pending' | 'overdue',
): Array<{ category: string; total: number; percentage: number }> {
  const filtered = statusFilter
    ? expenses.filter((e) => e.status === statusFilter)
    : expenses
  
  const grouped: Record<string, number> = {}
  let total = 0
  
  filtered.forEach((expense) => {
    grouped[expense.category] = (grouped[expense.category] || 0) + expense.value
    total += expense.value
  })
  
  return Object.entries(grouped)
    .map(([category, categoryTotal]) => ({
      category,
      total: categoryTotal,
      percentage: total > 0 ? (categoryTotal / total) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total)
}

/**
 * Calculates period comparison metrics
 */
export function calculatePeriodComparison(
  currentData: { revenue: number; expenses: number; profit: number },
  comparisonData: { revenue: number; expenses: number; profit: number },
): {
  revenueChange: number
  expensesChange: number
  profitChange: number
  revenueChangePercent: number
  expensesChangePercent: number
  profitChangePercent: number
} {
  const revenueChange = currentData.revenue - comparisonData.revenue
  const expensesChange = currentData.expenses - comparisonData.expenses
  const profitChange = currentData.profit - comparisonData.profit
  
  const revenueChangePercent =
    comparisonData.revenue > 0
      ? (revenueChange / comparisonData.revenue) * 100
      : currentData.revenue > 0
        ? 100
        : 0
  
  const expensesChangePercent =
    comparisonData.expenses > 0
      ? (expensesChange / comparisonData.expenses) * 100
      : currentData.expenses > 0
        ? 100
        : 0
  
  const profitChangePercent =
    comparisonData.profit !== 0
      ? (profitChange / Math.abs(comparisonData.profit)) * 100
      : currentData.profit > 0
        ? 100
        : currentData.profit < 0
          ? -100
          : 0
  
  return {
    revenueChange,
    expensesChange,
    profitChange,
    revenueChangePercent,
    expensesChangePercent,
    profitChangePercent,
  }
}

/**
 * Filters payments by date range
 */
export function filterPaymentsByDateRange(
  payments: Payment[],
  startDate: Date,
  endDate: Date,
): Payment[] {
  return payments.filter((payment) => {
    const paymentDate = parseISO(payment.dueDate)
    return isWithinInterval(paymentDate, {
      start: startOfDay(startDate),
      end: endOfDay(endDate),
    })
  })
}

/**
 * Filters expenses by date range
 */
export function filterExpensesByDateRange(
  expenses: Expense[],
  startDate: Date,
  endDate: Date,
): Expense[] {
  return expenses.filter((expense) => {
    const expenseDate = expense.dueDate
      ? parseISO(expense.dueDate)
      : expense.paymentDate
        ? parseISO(expense.paymentDate)
        : parseISO(expense.date)
    return isWithinInterval(expenseDate, {
      start: startOfDay(startDate),
      end: endOfDay(endDate),
    })
  })
}

/**
 * Gets contracts ending in the next N days
 */
// Calculate final job value with discount applied
export function getJobFinalValue(job: { value: number; hasDiscount?: boolean | null; discountPercent?: number | null }): number {
  if (job.hasDiscount && job.discountPercent) {
    return job.value * (1 - job.discountPercent / 100)
  }
  return job.value
}

export function getContractsEndingSoon(
  jobs: Job[],
  days: number = 30,
): Array<{ job: Job; daysUntilEnd: number; monthlyRevenue: number }> {
  const today = new Date()
  const futureDate = addMonths(today, 1) // 30 days approximately
  
  return jobs
    .filter((job) => {
      if (job.type !== 'Recorrente' || !job.contractEndDate) return false
      const endDate = parseISO(job.contractEndDate)
      return endDate >= today && endDate <= futureDate
    })
    .map((job) => {
      const endDate = parseISO(job.contractEndDate!)
      const daysUntilEnd = Math.ceil(
        (endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      )
      return {
        job,
        daysUntilEnd,
        monthlyRevenue: job.value || 0,
      }
    })
    .sort((a, b) => a.daysUntilEnd - b.daysUntilEnd)
}
