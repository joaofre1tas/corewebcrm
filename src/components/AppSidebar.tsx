import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  LogOut,
  FolderOpen,
  ListTodo,
  Receipt,
  Home,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/components/AuthProvider'
import { ModeToggle } from '@/components/ModeToggle'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet'

interface AppSidebarProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function AppSidebar({ open, onOpenChange }: AppSidebarProps) {
  const location = useLocation()
  const { signOut } = useAuth()
  const isMobile = useIsMobile()

  const links = [
    { href: '/', label: 'Início', icon: Home },
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/clientes', label: 'Clientes', icon: Users },
    { href: '/projetos', label: 'Projetos', icon: FolderOpen },
    { href: '/despesas', label: 'Despesas', icon: Receipt },
    { href: '/tarefas', label: 'Tarefas', icon: ListTodo },
  ]

  const SidebarContent = () => (
    <div className={cn(
      "flex h-full flex-col py-6 gap-6 bg-card",
      isMobile ? "w-56 px-4 border-r" : "w-20 items-center px-0 border-r"
    )}>
      <div className={cn("mb-2", isMobile ? "px-2" : "")}>
        <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg">
          C
        </div>
      </div>

      <div className={cn("flex-1 flex flex-col w-full", isMobile ? "gap-2" : "gap-4 items-center")}>
        {links.map((link) => {
          const Icon = link.icon
          const isActive = location.pathname === link.href

          if (isMobile) {
            return (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => onOpenChange?.(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
                  isActive
                    ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="font-medium">{link.label}</span>
              </Link>
            )
          }

          return (
            <Tooltip key={link.href} delayDuration={0}>
              <TooltipTrigger asChild>
                <Link to={link.href} className="flex items-center justify-center">
                  <div
                    className={cn(
                      'h-12 w-12 rounded-full flex items-center justify-center transition-all duration-200',
                      isActive
                        ? 'bg-black text-white dark:bg-white dark:text-black shadow-lg scale-105'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>{link.label}</p>
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>

      <div className={cn(
        "flex items-center",
        isMobile ? "px-3 gap-2" : "flex-col gap-4"
      )}>
        {isMobile ? (
          <>
            <ModeToggle />
            <button
              onClick={() => {
                signOut()
                onOpenChange?.(false)
              }}
              className="h-10 w-10 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-all duration-200"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </>
        ) : (
          <>
            <ModeToggle />
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => signOut()}
                  className="h-12 w-12 rounded-full flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-all duration-200"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>Sair</p>
              </TooltipContent>
            </Tooltip>
          </>
        )}
      </div>
    </div>
  )

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="left" className="p-0 [&>button]:hidden">
          <SidebarContent />
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <div className="fixed left-0 top-0 z-50 h-full w-20">
      <SidebarContent />
    </div>
  )
}
