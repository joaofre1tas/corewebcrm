import { Link, useLocation } from 'react-router-dom'
import { Home, LayoutDashboard, Activity as ActivityIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function BottomNav() {
  const location = useLocation()

  const navItems = [
    { label: 'Início', href: '/', icon: Home },
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Atividades', href: '/atividades', icon: ActivityIcon },
  ]

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <nav className="bg-white dark:bg-card rounded-full shadow-lg border border-border px-2 py-2">
        <div className="flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.href

            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex items-center justify-center h-10 px-4 rounded-full transition-all duration-200',
                  isActive
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                )}
              >
                <Icon className="h-5 w-5" />
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
