import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { PaymentStatus } from '@/types'

interface PaymentStatusBadgeProps {
  status: PaymentStatus
  className?: string
}

export function PaymentStatusBadge({
  status,
  className,
}: PaymentStatusBadgeProps) {
  const getStatusConfig = (status: PaymentStatus) => {
    switch (status) {
      case 'paid':
        return {
          label: 'Pago',
          className:
            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 hover:bg-emerald-100',
        }
      case 'pending':
        return {
          label: 'Pendente',
          className:
            'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 hover:bg-amber-100',
        }
      case 'overdue':
        return {
          label: 'Atrasado',
          className:
            'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300 hover:bg-rose-100',
        }
      case 'canceled':
        return {
          label: 'Cancelado',
          className:
            'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-100',
        }
      default:
        return {
          label: status,
          className:
            'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        }
    }
  }

  const config = getStatusConfig(status)

  return (
    <Badge
      className={cn(
        'shadow-none rounded-full px-2.5 py-0.5',
        config.className,
        className,
      )}
    >
      {config.label}
    </Badge>
  )
}
