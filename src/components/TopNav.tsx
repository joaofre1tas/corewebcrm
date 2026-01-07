import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/hooks/use-mobile'

interface TopNavProps {
  className?: string
}

export function TopNav({ className }: TopNavProps) {
  const location = useLocation()
  const isMobile = useIsMobile()

  const navItems = [
    { label: 'Início', href: '/' },
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Atividades', href: '/atividades' },
  ]

  return (
    <div className={cn('flex justify-center w-full', className)}>
      <nav className={cn(
        "flex items-center bg-white dark:bg-card rounded-full shadow-sm border",
        isMobile ? "gap-0.5 p-1" : "gap-1 p-1.5"
      )}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.href

          return (
            <Link
              key={item.label}
              to={item.href}
              className={cn(
                'rounded-full font-medium transition-all duration-200',
                isMobile 
                  ? 'px-3 py-1.5 text-xs' 
                  : 'px-6 py-2 text-sm',
                isActive
                  ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
              )}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
