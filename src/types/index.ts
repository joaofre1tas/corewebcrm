export type ClientType = 'Recorrente' | 'Pontual' | 'Híbrido'
export type ClientStatus = 'Ativo' | 'Pausado' | 'Encerrado'

export type JobType = 'Recorrente' | 'Pontual'
export type JobStatus = 'Em Andamento' | 'Entregue' | 'Cancelado'
export type PaymentType = 'À vista' | '1+1'

export type RecurrenceType = 'days' | 'weeks' | 'months'
export type TaskStatus = 'pending' | 'completed' | 'archived'

export type PaymentBillingType = 'BOLETO' | 'CREDIT_CARD' | 'PIX'
export type PaymentStatus = 'pending' | 'paid' | 'overdue' | 'canceled'

export interface ExpenseCategory {
  id: string
  userId?: string | null
  name: string
  createdAt: string
}

export type ExpensePaymentMethod = 'PIX' | 'BOLETO' | 'CARTAO_CREDITO'
export type ExpenseStatus = 'paid' | 'pending' | 'overdue'

export type ActivityType =
  | 'client_created'
  | 'client_updated'
  | 'client_deleted'
  | 'client_synced_asaas'
  | 'payment_created'
  | 'payment_updated'
  | 'payment_deleted'
  | 'payment_status_changed'
  | 'job_created'
  | 'job_updated'
  | 'job_deleted'
  | 'task_created'
  | 'task_updated'
  | 'task_deleted'
  | 'task_completed'
  | 'expense_created'
  | 'expense_updated'
  | 'expense_deleted'
  | 'expense_status_changed'

export type ActivityEntityType = 'client' | 'payment' | 'job' | 'task' | 'expense'

export interface Activity {
  id: string
  userId: string
  type: ActivityType
  entityType: ActivityEntityType
  entityId: string
  description: string
  metadata?: Record<string, any> | null
  createdAt: string
}

export type NotificationType =
  | 'payment_overdue'
  | 'expense_overdue'
  | 'contract_ending'
  | 'task_due'
  | 'payment_received'
  | 'payment_created'
  | 'expense_created'
  | 'job_created'
  | 'client_created'
  | 'task_created'
  | 'contract_ending_soon'
  | 'job_overdue'

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  message: string
  entityType?: string | null
  entityId?: string | null
  read: boolean
  readAt?: string | null
  createdAt: string
}

export interface Client {
  id: string
  name: string
  website?: string | null
  instagram?: string | null
  whatsapp?: string | null
  responsible_name?: string | null
  visual_id_link?: string | null
  general_drive_link?: string | null
  access_doc_link?: string | null
  type: ClientType
  status: ClientStatus
  asaas_customer_id?: string | null
  billing_cpf_cnpj?: string | null
  billing_email?: string | null
  billing_mobile_phone?: string | null
  createdAt: string
}

export interface Job {
  id: string
  clientId: string
  title: string
  type: JobType
  status: JobStatus
  value: number
  startDate: string
  deliveryDate?: string | null
  contractEndDate?: string | null
  paymentType?: PaymentType | null
  hasDiscount?: boolean | null
  discountPercent?: number | null
  contractLink?: string | null
  requiresNf?: boolean | null
  billingType?: PaymentBillingType | null
  autoCreatePayment?: boolean | null
  finePercentage?: number | null
  interestPercentage?: number | null
  asaasSubscriptionId?: string | null
  description?: string | null
  publicShareToken?: string | null
  publicShareEnabled?: boolean
  publicSharePassword?: string | null
  createdAt: string
}

export interface JobFile {
  id: string
  jobId: string
  userId: string
  fileName: string
  filePath: string
  fileSize: number
  fileType: string
  createdAt: string
}

export interface JobComment {
  id: string
  jobId: string
  userId: string
  content: string
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  clientId: string
  title: string
  description?: string | null
  dueDate: string
  isRecurring?: boolean | null
  recurrenceInterval?: number | null
  recurrenceType?: RecurrenceType | null
  status: TaskStatus
  createdAt: string
}

export interface Payment {
  id: string
  clientId: string
  userId?: string | null
  value: number
  billingType: PaymentBillingType
  dueDate: string
  status: PaymentStatus
  description?: string | null
  asaasPaymentId?: string
  asaasInvoiceUrl?: string | null
  createdAt: string | null
}

export interface Expense {
  id: string
  userId?: string | null
  name: string
  value: number
  originalValue?: number | null
  description: string
  date: string
  category: string
  paymentMethod: ExpensePaymentMethod
  status: ExpenseStatus
  dueDate?: string | null
  paymentDate?: string | null
  isRecurring?: boolean | null
  recurrenceInterval?: number | null
  recurrenceType?: RecurrenceType | null
  recurrenceEndDate?: string | null
  jobId?: string | null
  createdAt: string
}
