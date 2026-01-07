import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react'
import {
  Client,
  Job,
  ClientType,
  ClientStatus,
  JobType,
  JobStatus,
  PaymentType,
  Task,
  TaskStatus,
  RecurrenceType,
  Payment,
  PaymentStatus,
  PaymentBillingType,
  Expense,
  ExpenseStatus,
  ExpenseCategory as ExpenseCategoryType,
  ExpensePaymentMethod,
  Activity,
  ActivityType,
  ActivityEntityType,
  Notification,
  NotificationType,
  JobFile,
  JobComment,
} from '@/types'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/components/AuthProvider'
import {
  generateShareToken,
  hashPassword,
  validatePassword,
} from '@/lib/publicShare'
import {
  generateAllNotifications,
  createPaymentReceivedNotification,
} from '@/utils/notificationGenerator'
import { parseISO, addDays, addWeeks, addMonths } from 'date-fns'

interface CRMContextType {
  clients: Client[]
  jobs: Job[]
  tasks: Task[]
  payments: Payment[]
  expenses: Expense[]
  expenseCategories: ExpenseCategoryType[]
  activities: Activity[]
  notifications: Notification[]
  unreadNotificationsCount: number
  loading: boolean
  addClient: (
    client: Omit<Client, 'id' | 'createdAt'>,
  ) => Promise<Client | null>
  updateClient: (id: string, data: Partial<Client>) => Promise<void>
  deleteClient: (id: string) => Promise<void>
  syncClientToAsaas: (clientId: string) => Promise<void>
  addJob: (job: Omit<Job, 'id' | 'createdAt'>) => Promise<void>
  updateJob: (id: string, data: Partial<Job>, options?: { deletePayments?: boolean }) => Promise<void>
  deleteJob: (id: string, options?: { deletePayments?: boolean }) => Promise<void>
  getClientById: (id: string) => Client | undefined
  getClientJobs: (clientId: string) => Job[]
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => Promise<void>
  updateTask: (id: string, data: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  fetchPayments: () => Promise<void>
  createPayment: (
    payment: Omit<
      Payment,
      | 'id'
      | 'createdAt'
      | 'status'
      | 'asaasPaymentId'
      | 'asaasInvoiceUrl'
      | 'userId'
    >,
  ) => Promise<void>
  deletePayment: (id: string) => Promise<void>
  getClientPayments: (clientId: string) => Payment[]
  fetchExpenses: () => Promise<void>
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>
  updateExpense: (id: string, data: Partial<Expense>) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
  fetchExpenseCategories: () => Promise<void>
  addExpenseCategory: (name: string) => Promise<void>
  updateExpenseCategory: (id: string, name: string) => Promise<void>
  deleteExpenseCategory: (id: string) => Promise<void>
  fetchActivities: () => Promise<void>
  logActivity: (
    type: ActivityType,
    entityType: ActivityEntityType,
    entityId: string,
    description: string,
    metadata?: Record<string, any>
  ) => Promise<void>
  getJobById: (id: string) => Job | undefined
  getJobPayments: (jobId: string) => Payment[]
  getJobExpenses: (jobId: string) => Expense[]
  updateJobPublicShare: (
    jobId: string,
    enabled: boolean,
    password?: string | null,
  ) => Promise<void>
  getPublicJobByToken: (token: string) => Promise<Job | null>
  validatePublicSharePassword: (
    token: string,
    password: string,
  ) => Promise<boolean>
  getPublicJobActivities: (jobId: string) => Promise<Activity[]>
  getPublicJobComments: (jobId: string) => Promise<any[]>
}

const CRMContext = createContext<CRMContextType | undefined>(undefined)

export function CRMProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategoryType[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)
  const { user } = useAuth()

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length

  useEffect(() => {
    if (user) {
      fetchClients()
      fetchJobs()
      fetchTasks()
      fetchPayments()
      fetchExpenses()
      fetchActivities()
      fetchNotifications()
      // Fetch categories separately to avoid blocking other data
      fetchExpenseCategories().catch((error) => {
        console.error('Failed to fetch expense categories:', error)
        setExpenseCategories([])
      })
    } else {
      setClients([])
      setJobs([])
      setTasks([])
      setPayments([])
      setExpenses([])
      setExpenseCategories([])
      setActivities([])
      setNotifications([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  // Sync notifications when data changes
  useEffect(() => {
    if (user && clients.length > 0) {
      // Wait a bit after initial load to avoid race conditions
      const timeoutId = setTimeout(() => {
        syncNotifications()
      }, 3000)

      return () => clearTimeout(timeoutId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payments.length, expenses.length, jobs.length, tasks.length, clients.length])

  const fetchClients = async () => {
    setLoading(true)
    const { data, error } = await supabase.from('clients').select('*')
    if (error) {
      console.error('Error fetching clients:', error)
    } else {
      setClients(data.map(mapClientFromDB))
    }
    setLoading(false)
  }

  const fetchJobs = async () => {
    setLoading(true)
    const { data, error } = await supabase.from('jobs').select('*')
    if (error) {
      console.error('Error fetching jobs:', error)
    } else {
      setJobs(data.map(mapJobFromDB))
    }
    setLoading(false)
  }

  const fetchTasks = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('due_date', { ascending: true })
    if (error) {
      console.error('Error fetching tasks:', error)
    } else {
      setTasks(data.map(mapTaskFromDB))
    }
    setLoading(false)
  }

  const fetchPayments = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('due_date', { ascending: false })
    if (error) {
      console.error('Error fetching payments:', error)
    } else {
      const previousPayments = payments
      const mappedPayments = data.map(mapPaymentFromDB)
      
      // Check for payments that changed status to "paid" and create notification
      if (previousPayments.length > 0) {
        for (const payment of mappedPayments) {
          if (payment.status === 'paid') {
            const previousPayment = previousPayments.find((p) => p.id === payment.id)
            if (previousPayment && previousPayment.status !== 'paid') {
              // Payment status changed to paid, create notification
              const notification = createPaymentReceivedNotification(payment)
              await createNotification(notification)
            }
          }
        }
      }
      
      // Fix payments without user_id
      const paymentsToFix = mappedPayments.filter((p) => !p.userId && user?.id)
      if (paymentsToFix.length > 0) {
        console.log(`Corrigindo ${paymentsToFix.length} pagamento(s) sem user_id...`)
        for (const payment of paymentsToFix) {
          try {
            const { error: updateError } = await supabase
              .from('payments')
              .update({ user_id: user.id })
              .eq('id', payment.id)
            
            if (updateError) {
              console.error(`Erro ao corrigir user_id do pagamento ${payment.id}:`, updateError)
            } else {
              console.log(`✅ Pagamento ${payment.id} corrigido com user_id`)
            }
          } catch (err) {
            console.error(`Erro ao corrigir pagamento ${payment.id}:`, err)
          }
        }
        // Refetch to get updated data
        const { data: updatedData } = await supabase
          .from('payments')
          .select('*')
          .order('due_date', { ascending: false })
        if (updatedData) {
          setPayments(updatedData.map(mapPaymentFromDB))
        }
      } else {
        setPayments(mappedPayments)
      }
    }
    setLoading(false)
  }

  const fetchExpenses = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('date', { ascending: false })
    if (error) {
      console.error('Error fetching expenses:', error)
    } else {
      // Check and update overdue expenses
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      const expensesToUpdate: { id: string; status: string }[] = []
      const mappedExpenses = data.map((exp) => {
        const expense = mapExpenseFromDB(exp)
        if (expense.status === 'pending' && expense.dueDate) {
          const dueDate = new Date(expense.dueDate)
          if (dueDate < today) {
            expensesToUpdate.push({ id: expense.id, status: 'overdue' })
            return { ...expense, status: 'overdue' as ExpenseStatus }
          }
        }
        return expense
      })

      // Update overdue expenses in batch
      if (expensesToUpdate.length > 0) {
        for (const exp of expensesToUpdate) {
          await supabase
            .from('expenses')
            .update({ status: 'overdue' })
            .eq('id', exp.id)
        }
      }

      setExpenses(mappedExpenses)
    }
    setLoading(false)
  }

  const addClient = async (clientData: Omit<Client, 'id' | 'createdAt'>) => {
    const { data, error } = await supabase
      .from('clients')
      .insert([
        {
          name: clientData.name,
          website: clientData.website,
          instagram: clientData.instagram,
          whatsapp: clientData.whatsapp,
          responsible_name: clientData.responsible_name,
          visual_id_link: clientData.visual_id_link,
          general_drive_link: clientData.general_drive_link,
          access_doc_link: clientData.access_doc_link,
          type: clientData.type,
          status: clientData.status,
          user_id: user?.id,
          billing_cpf_cnpj: clientData.billing_cpf_cnpj,
          billing_email: clientData.billing_email,
          billing_mobile_phone: clientData.billing_mobile_phone,
        },
      ])
      .select()

    if (error) throw error
    if (data && data[0]) {
      const newClient = mapClientFromDB(data[0])
      setClients((prev) => [...prev, newClient])
      
      // Log activity
      await logActivity(
        'client_created',
        'client',
        newClient.id,
        `Cliente "${newClient.name}" foi criado`,
        { name: newClient.name, type: newClient.type, status: newClient.status }
      )
      
      return newClient
    }
    return null
  }

  const updateClient = async (id: string, updateData: Partial<Client>) => {
    const { data, error } = await supabase
      .from('clients')
      .update({
        name: updateData.name,
        website: updateData.website,
        instagram: updateData.instagram,
        whatsapp: updateData.whatsapp,
        responsible_name: updateData.responsible_name,
        visual_id_link: updateData.visual_id_link,
        general_drive_link: updateData.general_drive_link,
        access_doc_link: updateData.access_doc_link,
        type: updateData.type,
        status: updateData.status,
        billing_cpf_cnpj: updateData.billing_cpf_cnpj,
        billing_email: updateData.billing_email,
        billing_mobile_phone: updateData.billing_mobile_phone,
      })
      .eq('id', id)
      .select()

    if (error) throw error
    if (data) {
      const updatedClient = mapClientFromDB(data[0])
      setClients((prev) =>
        prev.map((c) => (c.id === id ? updatedClient : c)),
      )
      
      // Log activity
      await logActivity(
        'client_updated',
        'client',
        id,
        `Cliente "${updatedClient.name}" foi atualizado`,
        { name: updatedClient.name, changes: Object.keys(updateData) }
      )
    }
  }

  const deleteClient = async (id: string) => {
    const client = clients.find((c) => c.id === id)
    const { error } = await supabase.from('clients').delete().eq('id', id)
    if (error) throw error
    setClients((prev) => prev.filter((c) => c.id !== id))
    setJobs((prev) => prev.filter((j) => j.clientId !== id))
    setTasks((prev) => prev.filter((t) => t.clientId !== id))
    setPayments((prev) => prev.filter((p) => p.clientId !== id))
    
    // Log activity
    if (client) {
      await logActivity(
        'client_deleted',
        'client',
        id,
        `Cliente "${client.name}" foi excluído`,
        { name: client.name }
      )
    }
  }

  const syncClientToAsaas = async (clientId: string) => {
    try {
      const client = clients.find((c) => c.id === clientId)
      if (!client) {
        throw new Error('Cliente não encontrado')
      }

      const { data, error } = await supabase.functions.invoke('asaas-test', {
        body: { clientId },
      })

      if (error) {
        console.error('Erro ao sincronizar cliente:', error)
        throw new Error(
          error.message || 'Erro ao vincular cliente ao Asaas. Verifique as configurações.',
        )
      }

      // Check if response contains error
      if (data && data.error) {
        throw new Error(data.error)
      }

      // Refresh clients to get the new asaas_customer_id
      await fetchClients()
      
      // Get updated client after refresh
      const { data: updatedClientData } = await supabase
        .from('clients')
        .select('*')
        .eq('id', clientId)
        .single()
      
      if (updatedClientData) {
        const updatedClient = mapClientFromDB(updatedClientData)
        // Log activity
        await logActivity(
          'client_synced_asaas',
          'client',
          clientId,
          `Cliente "${updatedClient.name}" foi sincronizado com Asaas`,
          { asaasCustomerId: updatedClient.asaas_customer_id }
        )
      }
    } catch (error) {
      console.error('Erro na sincronização com Asaas:', error)
      throw error instanceof Error
        ? error
        : new Error('Erro desconhecido ao sincronizar com Asaas')
    }
  }

  const addJob = async (jobData: Omit<Job, 'id' | 'createdAt'>) => {
    try {
      // Calculate final value with discount
      let finalValue = jobData.value
      if (jobData.hasDiscount && jobData.discountPercent) {
        finalValue = finalValue * (1 - jobData.discountPercent / 100)
      }

      const { data, error } = await supabase
        .from('jobs')
        .insert([
          {
            client_id: jobData.clientId,
            title: jobData.title,
            type: jobData.type,
            status: jobData.status,
            value: jobData.value,
            start_date: jobData.startDate,
            delivery_date: jobData.deliveryDate,
            payment_type: jobData.paymentType,
            has_discount: jobData.hasDiscount,
            discount_percent: jobData.discountPercent,
            contract_link: jobData.contractLink,
            requires_nf: jobData.requiresNf || false,
            billing_type: jobData.billingType || 'PIX',
            contract_end_date: jobData.contractEndDate || null,
            auto_create_payment: jobData.autoCreatePayment !== false, // default true
            fine_percentage: jobData.finePercentage || null,
            interest_percentage: jobData.interestPercentage || null,
            user_id: user?.id,
          },
        ])
        .select()

      if (error) throw error
      if (data) {
        const newJob = mapJobFromDB(data[0])
        setJobs((prev) => [...prev, newJob])
        
        // Log activity
        await logActivity(
          'job_created',
          'job',
          newJob.id,
          `Projeto "${newJob.title}" foi criado`,
          { 
            title: newJob.title, 
            value: newJob.value,
            type: newJob.type,
            clientId: newJob.clientId 
          }
        )

        // Auto-create subscription or payment if enabled and client is linked to Asaas
        console.log('Verificando criação automática de cobrança/assinatura:', {
          autoCreatePayment: jobData.autoCreatePayment,
          clientId: jobData.clientId,
          type: jobData.type,
          finePercentage: jobData.finePercentage,
          interestPercentage: jobData.interestPercentage,
        })

        if (jobData.autoCreatePayment !== false) {
          const client = clients.find((c) => c.id === jobData.clientId)
          console.log('Cliente encontrado:', {
            clientName: client?.name,
            hasAsaasId: !!client?.asaas_customer_id,
            asaasId: client?.asaas_customer_id,
          })

          if (client?.asaas_customer_id) {
            try {
              // For recurring jobs, create subscription instead of single payment
              if (jobData.type === 'Recorrente' && jobData.contractEndDate) {
                console.log('Criando assinatura automaticamente...')
                console.log('Valores para assinatura:', {
                  jobValue: jobData.value,
                  finalValue: finalValue,
                  hasDiscount: jobData.hasDiscount,
                  discountPercent: jobData.discountPercent,
                  finePercentage: jobData.finePercentage,
                  interestPercentage: jobData.interestPercentage,
                })
                
                if (finalValue <= 0) {
                  throw new Error('Valor do projeto deve ser maior que zero para criar assinatura')
                }
                
                let subscriptionData: any = null
                let subscriptionError: any = null
                
                try {
                  const response = await supabase.functions.invoke('asaas-test', {
                    body: {
                      action: 'createSubscription',
                      clientId: jobData.clientId,
                      value: finalValue,
                      billingType: jobData.billingType || 'PIX',
                      startDate: jobData.startDate.split('T')[0],
                      endDate: jobData.contractEndDate.split('T')[0],
                      description: jobData.title,
                      userId: user?.id,
                      jobId: newJob.id,
                    },
                  })
                  
                  subscriptionData = response.data
                  subscriptionError = response.error
                } catch (invokeError: any) {
                  console.error('Erro ao invocar Edge Function:', invokeError)
                  subscriptionError = invokeError
                  
                  // Try to extract error message from the error object
                  if (invokeError.data) {
                    subscriptionData = invokeError.data
                  }
                }

                console.log('Resposta da Edge Function (assinatura):', {
                  data: subscriptionData,
                  error: subscriptionError,
                })

                if (subscriptionError) {
                  console.error('Erro ao criar assinatura:', subscriptionError)
                  console.error('Detalhes do erro:', {
                    message: subscriptionError.message,
                    context: subscriptionError.context,
                    status: subscriptionError.status,
                    data: subscriptionData,
                  })
                  
                  // Try to get error details from the response
                  let errorMessage = subscriptionError.message || 'Erro ao criar assinatura'
                  
                  if (subscriptionData) {
                    if (subscriptionData.error) {
                      errorMessage = subscriptionData.error
                    } else if (typeof subscriptionData === 'string') {
                      try {
                        const parsed = JSON.parse(subscriptionData)
                        errorMessage = parsed.error || parsed.message || errorMessage
                      } catch {
                        errorMessage = subscriptionData
                      }
                    } else if (subscriptionData.message) {
                      errorMessage = subscriptionData.message
                    }
                  }
                  
                  throw new Error(errorMessage)
                }

                if (subscriptionData?.error) {
                  console.error('Erro na resposta da Edge Function:', subscriptionData)
                  throw new Error(subscriptionData.error)
                }

                // Check for subscriptionId in the response
                const subscriptionId = subscriptionData?.subscriptionId || subscriptionData?.id
                
                if (subscriptionId) {
                  // Update job with subscription ID
                  const { error: updateError } = await supabase
                    .from('jobs')
                    .update({ asaas_subscription_id: subscriptionId })
                    .eq('id', newJob.id)
                  
                  if (updateError) {
                    console.error('Erro ao atualizar job com subscription ID:', updateError)
                  } else {
                    // Update local state
                    setJobs((prev) =>
                      prev.map((j) =>
                        j.id === newJob.id
                          ? { ...j, asaasSubscriptionId: subscriptionId }
                          : j,
                      ),
                    )
                  }
                  
                  console.log('Assinatura criada com sucesso!', { subscriptionId })
                } else {
                  console.error('Resposta inválida da Edge Function:', subscriptionData)
                  throw new Error(`Resposta inválida da Edge Function: ${JSON.stringify(subscriptionData)}`)
                }
              } else {
                // For non-recurring jobs, create payment(s) as before
                console.log('Criando cobrança automaticamente...', {
                  finePercentage: jobData.finePercentage,
                  interestPercentage: jobData.interestPercentage,
                })
                // Calculate payment values based on payment type
                if (jobData.paymentType === '1+1' && jobData.deliveryDate) {
                  // Create two payments: 50% now, 50% on delivery
                  const firstPaymentValue = finalValue / 2
                  const secondPaymentValue = finalValue / 2

                  console.log('Criando pagamento 1+1:', {
                    first: firstPaymentValue,
                    second: secondPaymentValue,
                  })

                  // First payment (entrada)
                  await createPayment({
                    clientId: jobData.clientId,
                    value: firstPaymentValue,
                    billingType: jobData.billingType || 'PIX',
                    dueDate: jobData.startDate.split('T')[0],
                    description: `${jobData.title} - Entrada (50%)`,
                    finePercentage: jobData.finePercentage,
                    interestPercentage: jobData.interestPercentage,
                  })

                  // Second payment (entrega)
                  await createPayment({
                    clientId: jobData.clientId,
                    value: secondPaymentValue,
                    billingType: jobData.billingType || 'PIX',
                    dueDate: jobData.deliveryDate.split('T')[0],
                    description: `${jobData.title} - Entrega (50%)`,
                    finePercentage: jobData.finePercentage,
                    interestPercentage: jobData.interestPercentage,
                  })

                  // Refresh payments to ensure they appear in the dashboard
                  await fetchPayments()
                  
                  console.log('Cobranças criadas com sucesso!')
                } else {
                  // Single payment (à vista)
                  console.log('Criando pagamento à vista:', {
                    value: finalValue,
                    dueDate: jobData.startDate.split('T')[0],
                  })

                  await createPayment({
                    clientId: jobData.clientId,
                    value: finalValue,
                    billingType: jobData.billingType || 'PIX',
                    dueDate: jobData.startDate.split('T')[0],
                    description: jobData.title,
                    finePercentage: jobData.finePercentage,
                    interestPercentage: jobData.interestPercentage,
                  })

                  // Refresh payments to ensure they appear in the dashboard
                  await fetchPayments()
                  
                  console.log('Cobrança criada com sucesso!')
                }
              }
            } catch (paymentError: any) {
              console.error('Erro ao criar cobrança automaticamente:', paymentError)
              // Show error to user
              throw new Error(
                `Projeto criado, mas erro ao criar cobrança: ${paymentError.message || 'Erro desconhecido'}`,
              )
            }
          } else {
            console.warn(
              'Cliente não está vinculado ao Asaas. Cobrança não será criada automaticamente.',
            )
          }
        } else {
          console.log('Criação automática de cobrança desabilitada')
        }
      }
    } catch (error) {
      console.error('Erro ao criar projeto:', error)
      throw error
    }
  }

  const updateJob = async (id: string, updateData: Partial<Job>, options?: { deletePayments?: boolean }) => {
    const dbData: any = {}
    if (updateData.clientId) dbData.client_id = updateData.clientId
    if (updateData.title) dbData.title = updateData.title
    if (updateData.type) dbData.type = updateData.type
    if (updateData.status) dbData.status = updateData.status
    if (updateData.value !== undefined) dbData.value = updateData.value
    if (updateData.startDate) dbData.start_date = updateData.startDate
    if (updateData.deliveryDate !== undefined)
      dbData.delivery_date = updateData.deliveryDate || null
    if (updateData.paymentType) dbData.payment_type = updateData.paymentType
    if (updateData.hasDiscount !== undefined)
      dbData.has_discount = updateData.hasDiscount
    if (updateData.discountPercent !== undefined)
      dbData.discount_percent = updateData.discountPercent
    if (updateData.contractLink !== undefined)
      dbData.contract_link = updateData.contractLink
    if (updateData.requiresNf !== undefined)
      dbData.requires_nf = updateData.requiresNf
    if (updateData.billingType !== undefined)
      dbData.billing_type = updateData.billingType
    if (updateData.contractEndDate !== undefined)
      dbData.contract_end_date = updateData.contractEndDate || null
    if (updateData.autoCreatePayment !== undefined)
      dbData.auto_create_payment = updateData.autoCreatePayment
    if (updateData.description !== undefined)
      dbData.description = updateData.description || null

    const { data, error } = await supabase
      .from('jobs')
      .update(dbData)
      .eq('id', id)
      .select()

    if (error) throw error
    if (data) {
      setJobs((prev) =>
        prev.map((j) => (j.id === id ? mapJobFromDB(data[0]) : j)),
      )
      
      // If status changed to "Cancelado" and user wants to delete payments
      if (updateData.status === 'Cancelado' && options?.deletePayments) {
        const jobPayments = getJobPayments(id)
        for (const payment of jobPayments) {
          try {
            await deletePayment(payment.id)
          } catch (error) {
            console.error(`Erro ao excluir pagamento ${payment.id}:`, error)
            // Continue deleting other payments even if one fails
          }
        }
        // Refresh payments after deletion
        await fetchPayments()
      }
    }
  }

  const deleteJob = async (id: string, options?: { deletePayments?: boolean }) => {
    // If user wants to delete payments, do it before deleting the job
    if (options?.deletePayments) {
      const jobPayments = getJobPayments(id)
      for (const payment of jobPayments) {
        try {
          await deletePayment(payment.id)
        } catch (error) {
          console.error(`Erro ao excluir pagamento ${payment.id}:`, error)
          // Continue deleting other payments even if one fails
        }
      }
      // Refresh payments after deletion
      await fetchPayments()
    }
    
    // Also check for subscription and delete it from Asaas if exists
    const job = jobs.find((j) => j.id === id)
    if (job?.asaasSubscriptionId) {
      try {
        // Delete subscription from Asaas via Edge Function
        const { error: subscriptionError } = await supabase.functions.invoke(
          'asaas-test',
          {
            body: {
              action: 'deleteSubscription',
              subscriptionId: job.asaasSubscriptionId,
            },
          },
        )
        if (subscriptionError) {
          console.error('Erro ao excluir assinatura no Asaas:', subscriptionError)
          // Continue with job deletion even if subscription deletion fails
        }
      } catch (error) {
        console.error('Erro ao excluir assinatura:', error)
        // Continue with job deletion even if subscription deletion fails
      }
    }
    
    const { error } = await supabase.from('jobs').delete().eq('id', id)
    if (error) throw error
    setJobs((prev) => prev.filter((j) => j.id !== id))
  }

  const addTask = async (taskData: Omit<Task, 'id' | 'createdAt'>) => {
    const { data, error } = await supabase
      .from('tasks')
      .insert([
        {
          client_id: taskData.clientId,
          title: taskData.title,
          description: taskData.description,
          due_date: taskData.dueDate,
          is_recurring: taskData.isRecurring,
          recurrence_interval: taskData.recurrenceInterval,
          recurrence_type: taskData.recurrenceType,
          status: taskData.status,
          user_id: user?.id,
        },
      ])
      .select()

    if (error) throw error
    if (data) {
      const newTask = mapTaskFromDB(data[0])
      setTasks((prev) => [...prev, newTask])
      
      // Log activity
      await logActivity(
        'task_created',
        'task',
        newTask.id,
        `Tarefa "${newTask.title}" foi criada`,
        { 
          title: newTask.title, 
          clientId: newTask.clientId,
          dueDate: newTask.dueDate 
        }
      )
    }
  }

  const updateTask = async (id: string, updateData: Partial<Task>) => {
    // Buscar a tarefa atual antes de atualizar para verificar se é recorrente
    const currentTask = tasks.find((t) => t.id === id)
    const isCompletingRecurringTask =
      currentTask &&
      currentTask.isRecurring &&
      updateData.status === 'completed' &&
      currentTask.status !== 'completed' &&
      currentTask.recurrenceInterval &&
      currentTask.recurrenceType

    const dbData: any = {}
    if (updateData.clientId) dbData.client_id = updateData.clientId
    if (updateData.title) dbData.title = updateData.title
    if (updateData.description !== undefined)
      dbData.description = updateData.description
    if (updateData.dueDate) dbData.due_date = updateData.dueDate
    if (updateData.isRecurring !== undefined)
      dbData.is_recurring = updateData.isRecurring
    if (updateData.recurrenceInterval !== undefined)
      dbData.recurrence_interval = updateData.recurrenceInterval
    if (updateData.recurrenceType !== undefined)
      dbData.recurrence_type = updateData.recurrenceType
    if (updateData.status) dbData.status = updateData.status

    const { data, error } = await supabase
      .from('tasks')
      .update(dbData)
      .eq('id', id)
      .select()

    if (error) throw error
    if (data) {
      const updatedTask = mapTaskFromDB(data[0])
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? updatedTask : t)),
      )

      // Se uma tarefa recorrente foi marcada como concluída, criar a próxima
      if (isCompletingRecurringTask && currentTask) {
        try {
          // Calcular a próxima data baseada na recorrência
          const currentDueDate = parseISO(currentTask.dueDate)
          let nextDueDate: Date

          switch (currentTask.recurrenceType) {
            case 'days':
              nextDueDate = addDays(
                currentDueDate,
                currentTask.recurrenceInterval || 1,
              )
              break
            case 'weeks':
              nextDueDate = addWeeks(
                currentDueDate,
                currentTask.recurrenceInterval || 1,
              )
              break
            case 'months':
              nextDueDate = addMonths(
                currentDueDate,
                currentTask.recurrenceInterval || 1,
              )
              break
            default:
              return // Não criar próxima tarefa se tipo de recorrência inválido
          }

          // Criar nova tarefa com a mesma configuração, mas com nova data
          await addTask({
            clientId: currentTask.clientId,
            title: currentTask.title,
            description: currentTask.description || undefined,
            dueDate: nextDueDate.toISOString(),
            isRecurring: true,
            recurrenceInterval: currentTask.recurrenceInterval || undefined,
            recurrenceType: currentTask.recurrenceType || undefined,
            status: 'pending',
          })
        } catch (error) {
          console.error('Erro ao criar próxima tarefa recorrente:', error)
          // Não lançar erro para não quebrar a atualização da tarefa atual
        }
      }
    }
  }

  const deleteTask = async (id: string) => {
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) throw error
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }

  const addExpense = async (expenseData: Omit<Expense, 'id' | 'createdAt'>) => {
    // Check if expense is overdue
    let finalStatus = expenseData.status
    if (expenseData.dueDate && expenseData.status === 'pending') {
      const dueDate = new Date(expenseData.dueDate)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      if (dueDate < today) {
        finalStatus = 'overdue'
      }
    }

    // Preparar dados para inserção
    const insertData: any = {
      name: expenseData.name,
      value: expenseData.value,
      description: expenseData.description,
      date: expenseData.date,
      category: expenseData.category,
      payment_method: expenseData.paymentMethod,
      status: finalStatus,
      due_date: expenseData.dueDate || null,
      payment_date: expenseData.paymentDate || null,
      is_recurring: expenseData.isRecurring || false,
      recurrence_interval: expenseData.recurrenceInterval || null,
      recurrence_type: expenseData.recurrenceType || null,
      recurrence_end_date: expenseData.recurrenceEndDate || null,
      job_id: expenseData.jobId || null,
      user_id: user?.id,
    }
    
    // Tentar adicionar original_value (pode não existir se migration não foi aplicada)
    try {
      insertData.original_value = expenseData.value
    } catch (e) {
      // Ignorar se não conseguir adicionar
    }

    let { data, error } = await supabase
      .from('expenses')
      .insert([insertData])
      .select()

    // Se der erro por campo não existir, tentar sem original_value
    if (error && (error.message?.includes('original_value') || error.code === '42703' || error.message?.includes('column "original_value" does not exist') || error.message?.includes("Could not find the 'original_value' column"))) {
      console.warn('Campo original_value não existe, criando despesa sem ele')
      delete insertData.original_value
      const retryResult = await supabase
        .from('expenses')
        .insert([insertData])
        .select()
      
      if (retryResult.error) {
        throw retryResult.error
      }
      data = retryResult.data
      error = null
    } else if (error) {
      throw error
    }
    if (data) {
      const newExpense = mapExpenseFromDB(data[0])
      setExpenses((prev) => [...prev, newExpense])
      
      // Log activity
      await logActivity(
        'expense_created',
        'expense',
        newExpense.id,
        `Despesa "${newExpense.name}" de ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(newExpense.value)} foi criada`,
        { 
          name: newExpense.name, 
          value: newExpense.value,
          category: newExpense.category,
          status: newExpense.status 
        }
      )
    }
  }

  const updateExpense = async (id: string, updateData: Partial<Expense>) => {
    const dbData: any = {}
    if (updateData.name !== undefined) dbData.name = updateData.name
    if (updateData.value !== undefined) dbData.value = updateData.value
    if (updateData.description !== undefined)
      dbData.description = updateData.description
    if (updateData.date) dbData.date = updateData.date
    if (updateData.category) dbData.category = updateData.category
    if (updateData.paymentMethod) dbData.payment_method = updateData.paymentMethod
    if (updateData.status !== undefined) {
      dbData.status = updateData.status
      // Auto-update payment_date when status changes to paid
      if (updateData.status === 'paid' && !updateData.paymentDate) {
        dbData.payment_date = new Date().toISOString().split('T')[0]
      }
    }
    if (updateData.dueDate !== undefined) {
      dbData.due_date = updateData.dueDate
      // Check if expense becomes overdue
      if (updateData.dueDate && updateData.status === 'pending') {
        const dueDate = new Date(updateData.dueDate)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        if (dueDate < today) {
          dbData.status = 'overdue'
        }
      }
    }
    if (updateData.paymentDate !== undefined) dbData.payment_date = updateData.paymentDate
    if (updateData.isRecurring !== undefined)
      dbData.is_recurring = updateData.isRecurring
    if (updateData.recurrenceInterval !== undefined)
      dbData.recurrence_interval = updateData.recurrenceInterval
    if (updateData.recurrenceType !== undefined)
      dbData.recurrence_type = updateData.recurrenceType
    if (updateData.recurrenceEndDate !== undefined)
      dbData.recurrence_end_date = updateData.recurrenceEndDate
    if (updateData.jobId !== undefined) dbData.job_id = updateData.jobId

    const { data, error } = await supabase
      .from('expenses')
      .update(dbData)
      .eq('id', id)
      .select()

    if (error) throw error
    if (data) {
      setExpenses((prev) =>
        prev.map((e) => (e.id === id ? mapExpenseFromDB(data[0]) : e)),
      )
    }
  }

  const deleteExpense = async (id: string) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id)
    if (error) throw error
    setExpenses((prev) => prev.filter((e) => e.id !== id))
  }

  const fetchExpenseCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('expense_categories')
        .select('*')
        .order('name', { ascending: true })
      
      if (error) {
        console.error('Error fetching expense categories:', error)
        // If table doesn't exist yet, initialize with default categories
        if (error.code === '42P01') {
          // Table doesn't exist, will be created by migration
          setExpenseCategories([])
          return
        }
        // For other errors, set empty array and continue
        setExpenseCategories([])
        return
      }

      if (data && data.length === 0) {
        // Initialize with default categories if none exist
        const defaultCategories = [
          'Marketing',
          'Servidor',
          'Software',
          'Salário',
          'Freelancer',
          'Material',
          'Transporte',
          'Outros',
        ]
        const categoriesToInsert = defaultCategories.map((name) => ({
          name,
          user_id: user?.id,
        }))
        const { data: inserted, error: insertError } = await supabase
          .from('expense_categories')
          .insert(categoriesToInsert)
          .select()
        if (!insertError && inserted) {
          const categories = inserted.map(mapExpenseCategoryFromDB)
          // Sort alphabetically
          categories.sort((a, b) => a.name.localeCompare(b.name))
          setExpenseCategories(categories)
        } else if (insertError) {
          console.error('Error inserting default categories:', insertError)
          setExpenseCategories([])
        }
      } else if (data) {
        const categories = data.map(mapExpenseCategoryFromDB)
        // Sort alphabetically (should already be sorted from query, but ensure it)
        categories.sort((a, b) => a.name.localeCompare(b.name))
        setExpenseCategories(categories)
      }
    } catch (error) {
      console.error('Error in fetchExpenseCategories:', error)
      setExpenseCategories([])
    }
  }

  const addExpenseCategory = async (name: string) => {
    const { data, error } = await supabase
      .from('expense_categories')
      .insert([{ name, user_id: user?.id }])
      .select()
    if (error) throw error
    if (data) {
      const newCategories = [...expenseCategories, mapExpenseCategoryFromDB(data[0])]
      // Sort alphabetically
      newCategories.sort((a, b) => a.name.localeCompare(b.name))
      setExpenseCategories(newCategories)
    }
  }

  const updateExpenseCategory = async (id: string, name: string) => {
    const { data, error } = await supabase
      .from('expense_categories')
      .update({ name })
      .eq('id', id)
      .select()
    if (error) throw error
    if (data) {
      const updatedCategories = expenseCategories.map((c) =>
        c.id === id ? mapExpenseCategoryFromDB(data[0]) : c
      )
      // Sort alphabetically
      updatedCategories.sort((a, b) => a.name.localeCompare(b.name))
      setExpenseCategories(updatedCategories)
    }
  }

  const deleteExpenseCategory = async (id: string) => {
    const { error } = await supabase.from('expense_categories').delete().eq('id', id)
    if (error) throw error
    setExpenseCategories((prev) => prev.filter((c) => c.id !== id))
  }

  const createPayment = async (
    paymentData: Omit<
      Payment,
      | 'id'
      | 'createdAt'
      | 'status'
      | 'asaasPaymentId'
      | 'asaasInvoiceUrl'
      | 'userId'
    > & {
      finePercentage?: number | null
      interestPercentage?: number | null
    },
  ) => {
    try {
      // Check if client is linked to Asaas
      const client = clients.find((c) => c.id === paymentData.clientId)
      if (!client) {
        throw new Error('Cliente não encontrado')
      }

      if (!client.asaas_customer_id) {
        throw new Error(
          'Cliente não está vinculado ao Asaas. Vincule o cliente antes de criar uma cobrança.',
        )
      }

      const requestBody: any = {
        clientId: paymentData.clientId,
        value: paymentData.value,
        billingType: paymentData.billingType,
        dueDate: paymentData.dueDate,
        description: paymentData.description,
        fine: paymentData.finePercentage,
        interest: paymentData.interestPercentage,
        userId: user?.id,
      }

      console.log('Enviando requisição para Edge Function:', {
        ...requestBody,
        fine: paymentData.finePercentage,
        interest: paymentData.interestPercentage,
        fineType: typeof paymentData.finePercentage,
        interestType: typeof paymentData.interestPercentage,
      })

      const { data, error } = await supabase.functions.invoke('asaas-test', {
        body: requestBody,
      })

      if (error) {
        console.error('Erro ao criar pagamento:', error)
        console.error('Detalhes do erro:', {
          message: error.message,
          context: error.context,
          status: error.status,
        })
        
        // Try to parse error response if available
        let errorMessage = error.message || 'Erro ao criar cobrança no Asaas. Verifique as configurações.'
        
        // Try to get error from context if it's a Response object
        if (error.context && error.context instanceof Response) {
          try {
            const errorData = await error.context.json()
            if (errorData.error) {
              errorMessage = errorData.error
            } else if (errorData.message) {
              errorMessage = errorData.message
            }
          } catch (parseError) {
            console.error('Erro ao fazer parse da resposta de erro:', parseError)
          }
        }
        
        // If we have data with error, use that
        if (data && data.error) {
          errorMessage = data.error
        }
        
        throw new Error(errorMessage)
      }

      // Check if response contains error
      if (data && data.error) {
        console.error('Erro na resposta da Edge Function:', data)
        throw new Error(data.error)
      }

      // The edge function should return the created payment.
      // If successful, we add it to the state.
      if (data) {
        const newPayment = mapPaymentFromDB(data)
        setPayments((prev) => [newPayment, ...prev])

        // Refresh clients in case asaas_customer_id was updated
        await fetchClients()
        
        // Log activity
        await logActivity(
          'payment_created',
          'payment',
          newPayment.id,
          `Cobrança de ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(newPayment.value)} foi criada${newPayment.description ? `: ${newPayment.description}` : ''}`,
          { 
            value: newPayment.value, 
            billingType: newPayment.billingType,
            dueDate: newPayment.dueDate,
            clientId: newPayment.clientId 
          }
        )
      } else {
        throw new Error('Resposta inválida da Edge Function')
      }
    } catch (error) {
      console.error('Erro ao criar pagamento:', error)
      throw error instanceof Error
        ? error
        : new Error('Erro desconhecido ao criar pagamento')
    }
  }

  const getClientById = (id: string) => clients.find((c) => c.id === id)

  const getClientJobs = (clientId: string) =>
    jobs.filter((j) => j.clientId === clientId)

  const getClientPayments = (clientId: string) =>
    payments.filter((p) => p.clientId === clientId)

  const deletePayment = async (id: string) => {
    console.log('Iniciando exclusão de pagamento:', id)
    
    // First, get the payment to check if it has an Asaas ID
    const payment = payments.find((p) => p.id === id)
    
    if (!payment) {
      console.error('Pagamento não encontrado no estado local:', id)
      throw new Error('Pagamento não encontrado')
    }

    console.log('Pagamento encontrado:', {
      id: payment.id,
      asaasPaymentId: payment.asaasPaymentId,
      userId: payment.userId,
      currentUser: user?.id,
    })

    // If payment has asaasPaymentId, delete it from Asaas first
    if (payment.asaasPaymentId) {
      try {
        console.log('Deletando pagamento no Asaas:', payment.asaasPaymentId)
        const { data, error: functionError } = await supabase.functions.invoke(
          'asaas-test',
          {
            body: {
              action: 'deletePayment',
              paymentId: payment.asaasPaymentId,
            },
          },
        )

        if (functionError) {
          console.error('Erro ao deletar no Asaas:', functionError)
          // Continue with local deletion even if Asaas deletion fails
        } else if (data?.error) {
          console.error('Erro retornado pela Edge Function:', data.error)
          // Continue with local deletion even if Asaas deletion fails
        } else {
          console.log('Pagamento deletado no Asaas com sucesso')
        }
      } catch (error) {
        console.error('Erro ao chamar Edge Function:', error)
        // Continue with local deletion even if Asaas deletion fails
      }
    }

    // Delete from local database
    console.log('Deletando pagamento do banco de dados local...')
    
    // Try to delete normally first
    const { error, data } = await supabase
      .from('payments')
      .delete()
      .eq('id', id)
      .select()

    console.log('Resultado da exclusão:', {
      error,
      data,
      deletedRows: data?.length || 0,
    })

    // If deletion failed or no rows deleted, use Edge Function
    if (error || !data || data.length === 0) {
      console.log('Exclusão local falhou, usando Edge Function...')
      
      if (!user?.id) {
        throw new Error('Usuário não autenticado')
      }

      try {
        const { data: fixData, error: fixError } = await supabase.functions.invoke(
          'asaas-test',
          {
            body: {
              action: 'fixAndDeletePayment',
              paymentId: id,
              userId: user.id,
            },
          },
        )

        if (fixError) {
          console.error('Erro ao deletar via Edge Function:', fixError)
          // Check if payment still exists
          const { data: stillExists } = await supabase
            .from('payments')
            .select('id')
            .eq('id', id)
            .maybeSingle()
          
          if (!stillExists) {
            // Payment was deleted, just update UI
            console.log('✅ Pagamento deletado (verificado)')
            setPayments((prev) => prev.filter((p) => p.id !== id))
            await fetchPayments()
            return
          }
          
          throw new Error('Não foi possível deletar o pagamento. Verifique se você tem permissão.')
        }

        if (fixData?.success) {
          console.log('✅ Pagamento deletado com sucesso via Edge Function')
          setPayments((prev) => prev.filter((p) => p.id !== id))
          await fetchPayments()
          return
        } else {
          // Check if payment still exists
          const { data: stillExists } = await supabase
            .from('payments')
            .select('id')
            .eq('id', id)
            .maybeSingle()
          
          if (!stillExists) {
            // Payment was deleted, just update UI
            console.log('✅ Pagamento deletado (verificado)')
            setPayments((prev) => prev.filter((p) => p.id !== id))
            await fetchPayments()
            return
          }
          
          throw new Error(fixData?.error || 'Erro ao deletar pagamento via Edge Function')
        }
      } catch (edgeError: any) {
        console.error('Erro ao chamar Edge Function:', edgeError)
        
        // Check if payment still exists
        const { data: stillExists } = await supabase
          .from('payments')
          .select('id')
          .eq('id', id)
          .maybeSingle()
        
        if (!stillExists) {
          // Payment was deleted, just update UI
          console.log('✅ Pagamento deletado (verificado após erro)')
          setPayments((prev) => prev.filter((p) => p.id !== id))
          await fetchPayments()
          return
        }
        
        throw new Error('Não foi possível deletar o pagamento. Verifique se você tem permissão.')
      }
    }
    
    console.log('✅ Pagamento deletado com sucesso do banco de dados')
    
    // Log activity
    await logActivity(
      'payment_deleted',
      'payment',
      id,
      `Cobrança "${payment.description || 'Cobrança Avulsa'}" foi excluída`,
      { 
        value: payment.value, 
        description: payment.description,
        clientId: payment.clientId 
      }
    )
    
    // Update local state
    setPayments((prev) => prev.filter((p) => p.id !== id))
    
    // Refetch to ensure consistency
    await fetchPayments()
  }

  const fetchActivities = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100) // Limit to last 100 activities for performance
    
    if (error) {
      console.error('Error fetching activities:', error)
    } else {
      setActivities(data.map(mapActivityFromDB))
    }
    setLoading(false)
  }

  const logActivity = async (
    type: ActivityType,
    entityType: ActivityEntityType,
    entityId: string,
    description: string,
    metadata?: Record<string, any>
  ) => {
    if (!user?.id) {
      console.warn('Cannot log activity: user not authenticated')
      return
    }

    try {
      const { data, error } = await supabase
        .from('activities')
        .insert([
          {
            user_id: user.id,
            type,
            entity_type: entityType,
            entity_id: entityId,
            description,
            metadata: metadata || null,
          },
        ])
        .select()
        .single()

      if (error) {
        console.error('Error logging activity:', error)
        // Don't throw - activity logging should not break the main flow
      } else if (data) {
        const newActivity = mapActivityFromDB(data)
        setActivities((prev) => [newActivity, ...prev].slice(0, 100)) // Keep only last 100 in state
      }
    } catch (error) {
      console.error('Error logging activity:', error)
      // Don't throw - activity logging should not break the main flow
    }
  }

  const mapNotificationFromDB = (dbNotification: any): Notification => ({
    id: dbNotification.id,
    userId: dbNotification.user_id,
    type: dbNotification.type as NotificationType,
    title: dbNotification.title,
    message: dbNotification.message,
    entityType: dbNotification.entity_type,
    entityId: dbNotification.entity_id,
    read: dbNotification.read,
    readAt: dbNotification.read_at,
    createdAt: dbNotification.created_at,
  })

  const fetchNotifications = async () => {
    if (!user?.id) return

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) {
      console.error('Error fetching notifications:', error)
    } else {
      setNotifications(data.map(mapNotificationFromDB))
    }
  }

  const markNotificationAsRead = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true, read_at: new Date().toISOString() })
      .eq('id', id)

    if (error) {
      console.error('Error marking notification as read:', error)
      throw error
    }

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true, readAt: new Date().toISOString() } : n)),
    )
  }

  const markAllNotificationsAsRead = async () => {
    if (!user?.id) return

    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id)
    if (unreadIds.length === 0) return

    const { error } = await supabase
      .from('notifications')
      .update({ read: true, read_at: new Date().toISOString() })
      .in('id', unreadIds)

    if (error) {
      console.error('Error marking all notifications as read:', error)
      throw error
    }

    setNotifications((prev) =>
      prev.map((n) => (n.read ? n : { ...n, read: true, readAt: new Date().toISOString() })),
    )
  }

  const createNotification = async (
    notificationData: Omit<Notification, 'id' | 'userId' | 'read' | 'readAt' | 'createdAt'>,
  ) => {
    if (!user?.id) {
      console.warn('Cannot create notification: user not authenticated')
      return
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert([
          {
            user_id: user.id,
            type: notificationData.type,
            title: notificationData.title,
            message: notificationData.message,
            entity_type: notificationData.entityType || null,
            entity_id: notificationData.entityId || null,
            read: false,
          },
        ])
        .select()
        .single()

      if (error) {
        console.error('Error creating notification:', error)
        // Don't throw - notification creation should not break the main flow
      } else if (data) {
        const newNotification = mapNotificationFromDB(data)
        setNotifications((prev) => [newNotification, ...prev].slice(0, 100))
      }
    } catch (error) {
      console.error('Error creating notification:', error)
      // Don't throw - notification creation should not break the main flow
    }
  }

  /**
   * Sync notifications based on current data
   * Checks for overdue items, due tasks, etc. and creates notifications
   */
  const syncNotifications = async () => {
    if (!user?.id || !clients.length) return

    try {
      // Generate all potential notifications
      const potentialNotifications = generateAllNotifications(
        payments,
        expenses,
        jobs,
        tasks,
        clients,
      )

      // Check which notifications already exist (unread) to avoid duplicates
      const existingNotifications = notifications.filter((n) => !n.read)
      
      for (const notification of potentialNotifications) {
        // Check if a similar notification already exists (same type, entity, and unread)
        const exists = existingNotifications.some(
          (existing) =>
            existing.type === notification.type &&
            existing.entityType === notification.entityType &&
            existing.entityId === notification.entityId,
        )

        if (!exists) {
          await createNotification(notification)
        }
      }
    } catch (error) {
      console.error('Error syncing notifications:', error)
      // Don't throw - notification sync should not break the main flow
    }
  }

  // Job Files Functions
  const fetchJobFiles = async (jobId: string): Promise<JobFile[]> => {
    if (!user?.id) return []

    const { data, error } = await supabase
      .from('job_files')
      .select('*')
      .eq('job_id', jobId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching job files:', error)
      return []
    }

    return data.map(mapJobFileFromDB)
  }

  const uploadJobFile = async (jobId: string, file: File): Promise<JobFile> => {
    if (!user?.id) throw new Error('User not authenticated')

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Arquivo muito grande. Tamanho máximo: 5MB')
    }

    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ]
    if (!allowedTypes.includes(file.type)) {
      throw new Error('Tipo de arquivo não permitido')
    }

    try {
      // Upload to Supabase Storage
      const fileExt = file.name.split('.').pop()
      const fileName = `${jobId}/${user.id}/${Date.now()}.${fileExt}`
      
      const { error: uploadError } = await supabase.storage
        .from('job-files')
        .upload(fileName, file, {
          contentType: file.type,
        })

      if (uploadError) throw uploadError

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('job-files')
        .getPublicUrl(fileName)

      // Save file metadata to database
      const { data, error: dbError } = await supabase
        .from('job_files')
        .insert([
          {
            job_id: jobId,
            user_id: user.id,
            file_name: file.name,
            file_path: fileName,
            file_size: file.size,
            file_type: file.type,
          },
        ])
        .select()
        .single()

      if (dbError) {
        // If DB insert fails, try to delete the uploaded file
        await supabase.storage.from('job-files').remove([fileName])
        throw dbError
      }

      return mapJobFileFromDB(data)
    } catch (error) {
      console.error('Error uploading job file:', error)
      throw error
    }
  }

  const deleteJobFile = async (fileId: string): Promise<void> => {
    if (!user?.id) throw new Error('User not authenticated')

    // Get file info first
    const { data: fileData, error: fetchError } = await supabase
      .from('job_files')
      .select('file_path')
      .eq('id', fileId)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !fileData) {
      throw new Error('Arquivo não encontrado')
    }

    // Delete from storage
    const { error: storageError } = await supabase.storage
      .from('job-files')
      .remove([fileData.file_path])

    if (storageError) {
      console.error('Error deleting file from storage:', storageError)
      // Continue to delete from DB even if storage deletion fails
    }

    // Delete from database
    const { error: dbError } = await supabase
      .from('job_files')
      .delete()
      .eq('id', fileId)
      .eq('user_id', user.id)

    if (dbError) throw dbError
  }

  // Job Comments Functions
  const fetchJobComments = async (jobId: string): Promise<JobComment[]> => {
    if (!user?.id) return []

    const { data, error } = await supabase
      .from('job_comments')
      .select('*')
      .eq('job_id', jobId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching job comments:', error)
      return []
    }

    return data.map(mapJobCommentFromDB)
  }

  const addJobComment = async (jobId: string, content: string): Promise<JobComment> => {
    if (!user?.id) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('job_comments')
      .insert([
        {
          job_id: jobId,
          user_id: user.id,
          content: content.trim(),
        },
      ])
      .select()
      .single()

    if (error) throw error

    return mapJobCommentFromDB(data)
  }

  const updateJobComment = async (commentId: string, content: string): Promise<void> => {
    if (!user?.id) throw new Error('User not authenticated')

    const { error } = await supabase
      .from('job_comments')
      .update({
        content: content.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', commentId)
      .eq('user_id', user.id)

    if (error) throw error
  }

  const deleteJobComment = async (commentId: string): Promise<void> => {
    if (!user?.id) throw new Error('User not authenticated')

    const { error } = await supabase
      .from('job_comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', user.id)

    if (error) throw error
  }

  // Helper functions
  const getJobById = (id: string): Job | undefined => {
    return jobs.find((job) => job.id === id)
  }

  const getJobPayments = (jobId: string): Payment[] => {
    const job = jobs.find((j) => j.id === jobId)
    if (!job) return []
    
    // Find payments linked to this job by clientId and description
    return payments.filter(
      (payment) =>
        payment.clientId === job.clientId &&
        (payment.description?.includes(job.title) ||
          job.title.includes(payment.description || '') ||
          payment.description?.includes(`${job.title} - Entrada`) ||
          payment.description?.includes(`${job.title} - Entrega`)),
    )
  }

  const getJobExpenses = (jobId: string): Expense[] => {
    return expenses.filter((expense) => expense.jobId === jobId)
  }

  // Public sharing functions
  const updateJobPublicShare = async (
    jobId: string,
    enabled: boolean,
    password?: string | null,
  ): Promise<void> => {
    if (!user?.id) throw new Error('User not authenticated')

    const dbData: any = {
      public_share_enabled: enabled,
    }

    if (enabled) {
      // Generate new token if enabling
      dbData.public_share_token = generateShareToken()

      // Hash password if provided
      if (password && password.trim()) {
        dbData.public_share_password = await hashPassword(password)
      } else {
        dbData.public_share_password = null
      }
    } else {
      // Disable sharing - clear token and password
      dbData.public_share_token = null
      dbData.public_share_password = null
    }

    const { data, error } = await supabase
      .from('jobs')
      .update(dbData)
      .eq('id', jobId)
      .eq('user_id', user.id)
      .select()

    if (error) throw error

    if (data && data[0]) {
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? mapJobFromDB(data[0]) : j)),
      )
    }
  }

  const getPublicJobByToken = async (token: string): Promise<Job | null> => {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('public_share_token', token)
      .eq('public_share_enabled', true)
      .single()

    if (error || !data) return null

    return mapJobFromDB(data)
  }

  const validatePublicSharePassword = async (
    token: string,
    password: string,
  ): Promise<boolean> => {
    const { data, error } = await supabase
      .from('jobs')
      .select('public_share_password')
      .eq('public_share_token', token)
      .eq('public_share_enabled', true)
      .single()

    if (error || !data || !data.public_share_password) {
      return false
    }

    return await validatePassword(password, data.public_share_password)
  }

  const getPublicJobActivities = async (jobId: string): Promise<Activity[]> => {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .eq('entity_type', 'job')
      .eq('entity_id', jobId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching public job activities:', error)
      return []
    }

    return data.map(mapActivityFromDB)
  }

  const getPublicJobComments = async (jobId: string): Promise<any[]> => {
    const { data, error } = await supabase
      .from('job_comments')
      .select('*')
      .eq('job_id', jobId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching public job comments:', error)
      return []
    }

    return data.map((comment: any) => ({
      id: comment.id,
      jobId: comment.job_id,
      content: comment.content,
      createdAt: comment.created_at,
      updatedAt: comment.updated_at,
    }))
  }

  return (
    <CRMContext.Provider
      value={{
        clients,
        jobs,
        tasks,
        payments,
        expenses,
        expenseCategories,
        activities,
        notifications,
        unreadNotificationsCount,
        loading,
        addClient,
        updateClient,
        deleteClient,
        syncClientToAsaas,
        addJob,
        updateJob,
        deleteJob,
        getClientById,
        getClientJobs,
        addTask,
        updateTask,
        deleteTask,
        fetchPayments,
        fetchExpenses,
        addExpense,
        updateExpense,
        deleteExpense,
        fetchExpenseCategories,
        addExpenseCategory,
        updateExpenseCategory,
        deleteExpenseCategory,
        fetchActivities,
        logActivity,
        fetchNotifications,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        createNotification,
        createPayment,
        deletePayment,
        getClientPayments,
        fetchJobFiles,
        uploadJobFile,
        deleteJobFile,
        fetchJobComments,
        addJobComment,
        updateJobComment,
        deleteJobComment,
        getJobById,
        getJobPayments,
        getJobExpenses,
        updateJobPublicShare,
        getPublicJobByToken,
        validatePublicSharePassword,
        getPublicJobActivities,
        getPublicJobComments,
      }}
    >
      {children}
    </CRMContext.Provider>
  )
}

// Helper functions for mapping
const mapJobFileFromDB = (dbFile: any): JobFile => ({
  id: dbFile.id,
  jobId: dbFile.job_id,
  userId: dbFile.user_id,
  fileName: dbFile.file_name,
  filePath: dbFile.file_path,
  fileSize: dbFile.file_size,
  fileType: dbFile.file_type,
  createdAt: dbFile.created_at,
})

const mapJobCommentFromDB = (dbComment: any): JobComment => ({
  id: dbComment.id,
  jobId: dbComment.job_id,
  userId: dbComment.user_id,
  content: dbComment.content,
  createdAt: dbComment.created_at,
  updatedAt: dbComment.updated_at,
})

// Helpers for data mapping
const mapClientFromDB = (dbClient: any): Client => ({
  id: dbClient.id,
  name: dbClient.name,
  website: dbClient.website,
  instagram: dbClient.instagram,
  whatsapp: dbClient.whatsapp,
  responsible_name: dbClient.responsible_name,
  visual_id_link: dbClient.visual_id_link,
  general_drive_link: dbClient.general_drive_link,
  access_doc_link: dbClient.access_doc_link,
  type: dbClient.type as ClientType,
  status: dbClient.status as ClientStatus,
  asaas_customer_id: dbClient.asaas_customer_id,
  billing_cpf_cnpj: dbClient.billing_cpf_cnpj,
  billing_email: dbClient.billing_email,
  billing_mobile_phone: dbClient.billing_mobile_phone,
  createdAt: dbClient.created_at,
})

const mapJobFromDB = (dbJob: any): Job => ({
  id: dbJob.id,
  clientId: dbJob.client_id,
  title: dbJob.title,
  type: dbJob.type as JobType,
  status: dbJob.status as JobStatus,
  value: Number(dbJob.value),
  startDate: dbJob.start_date,
  deliveryDate: dbJob.delivery_date,
  paymentType: dbJob.payment_type as PaymentType,
  hasDiscount: dbJob.has_discount,
  discountPercent: Number(dbJob.discount_percent),
  contractLink: dbJob.contract_link,
  requiresNf: dbJob.requires_nf,
  billingType: (dbJob.billing_type as 'PIX' | 'BOLETO') || 'PIX',
  contractEndDate: dbJob.contract_end_date || null,
  asaasSubscriptionId: dbJob.asaas_subscription_id || null,
  autoCreatePayment: dbJob.auto_create_payment,
  finePercentage: dbJob.fine_percentage ? Number(dbJob.fine_percentage) : null,
  interestPercentage: dbJob.interest_percentage ? Number(dbJob.interest_percentage) : null,
  description: dbJob.description || null,
  publicShareToken: dbJob.public_share_token || null,
  publicShareEnabled: dbJob.public_share_enabled || false,
  publicSharePassword: dbJob.public_share_password || null,
  createdAt: dbJob.created_at,
})

const mapTaskFromDB = (dbTask: any): Task => ({
  id: dbTask.id,
  clientId: dbTask.client_id,
  title: dbTask.title,
  description: dbTask.description,
  dueDate: dbTask.due_date,
  isRecurring: dbTask.is_recurring,
  recurrenceInterval: dbTask.recurrence_interval,
  recurrenceType: dbTask.recurrence_type as RecurrenceType,
  status: dbTask.status as TaskStatus,
  createdAt: dbTask.created_at,
})

const mapPaymentFromDB = (dbPayment: any): Payment => {
  const payment: Payment = {
    id: dbPayment.id,
    clientId: dbPayment.client_id,
    userId: dbPayment.user_id,
    value: Number(dbPayment.value),
    billingType: dbPayment.billing_type as PaymentBillingType,
    dueDate: dbPayment.due_date,
    status: dbPayment.status as PaymentStatus,
    description: dbPayment.description,
    asaasPaymentId: dbPayment.asaas_payment_id,
    asaasInvoiceUrl: dbPayment.asaas_invoice_url,
    createdAt: dbPayment.created_at,
  }
  
  // Log if user_id is missing
  if (!payment.userId) {
    console.warn('⚠️ Pagamento sem user_id:', payment.id, payment.description)
  }
  
  return payment
}

const mapExpenseFromDB = (dbExpense: any): Expense => ({
  id: dbExpense.id,
  userId: dbExpense.user_id,
  name: dbExpense.name || dbExpense.description,
  value: Number(dbExpense.value),
  originalValue: dbExpense.original_value ? Number(dbExpense.original_value) : null,
  description: dbExpense.description,
  date: dbExpense.date,
  category: dbExpense.category,
  paymentMethod: dbExpense.payment_method as ExpensePaymentMethod,
  status: dbExpense.status as ExpenseStatus,
  dueDate: dbExpense.due_date || null,
  paymentDate: dbExpense.payment_date || null,
  isRecurring: dbExpense.is_recurring || false,
  recurrenceInterval: dbExpense.recurrence_interval || null,
  recurrenceType: dbExpense.recurrence_type as RecurrenceType | null,
  recurrenceEndDate: dbExpense.recurrence_end_date || null,
  jobId: dbExpense.job_id || null,
  createdAt: dbExpense.created_at,
})

const mapExpenseCategoryFromDB = (dbCategory: any): ExpenseCategoryType => ({
  id: dbCategory.id,
  userId: dbCategory.user_id,
  name: dbCategory.name,
  createdAt: dbCategory.created_at,
})

const mapActivityFromDB = (dbActivity: any): Activity => ({
  id: dbActivity.id,
  userId: dbActivity.user_id,
  type: dbActivity.type as ActivityType,
  entityType: dbActivity.entity_type as ActivityEntityType,
  entityId: dbActivity.entity_id,
  description: dbActivity.description,
  metadata: dbActivity.metadata,
  createdAt: dbActivity.created_at,
})

export default function useCRMStore() {
  const context = useContext(CRMContext)
  if (context === undefined) {
    throw new Error('useCRMStore must be used within a CRMProvider')
  }
  return context
}
