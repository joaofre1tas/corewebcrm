import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AppSidebar } from '@/components/AppSidebar'
import { TopNav } from '@/components/TopNav'
import { BottomNav } from '@/components/BottomNav'
import { NotificationsDropdown } from '@/components/NotificationsDropdown'
import { GlobalSearch } from '@/components/GlobalSearch'
import { useAuth } from '@/components/AuthProvider'
import { Loader2, User, LogOut, Menu } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useIsMobile } from '@/hooks/use-mobile'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export default function Layout() {
  const { user, loading, signOut } = useAuth()
  const [avatarUrl, setAvatarUrl] = useState<string>('')
  const location = useLocation()
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (user) {
      const fetchProfile = async () => {
        const { data } = await supabase
          .from('profiles')
          .select('avatar_url')
          .eq('id', user.id)
          .single()

        if (data?.avatar_url) {
          setAvatarUrl(data.avatar_url)
        }
      }
      fetchProfile()
    }
  }, [user])

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden font-sans">
      <AppSidebar open={sidebarOpen} onOpenChange={setSidebarOpen} />
      <main className={cn("flex-1 h-full overflow-y-auto relative", isMobile ? "ml-0" : "ml-20")}>
        <div className={cn(
          "sticky top-0 z-40 w-full bg-background/80 backdrop-blur-sm",
          isMobile ? "px-4 py-3" : "px-8 py-6"
        )}>
          {isMobile ? (
            <div className="flex items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(true)}
                className="h-9 w-9"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="flex-1" />
              <div className="flex items-center gap-2">
                <GlobalSearch />
                <NotificationsDropdown />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Avatar className="h-9 w-9 border-2 border-white shadow-sm cursor-pointer hover:scale-105 transition-transform">
                      <AvatarImage src={avatarUrl} />
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                        {user.email?.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                      onClick={() => navigate('/settings')}
                      className="cursor-pointer"
                    >
                      <User className="mr-2 h-4 w-4" />
                      Minha conta
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => signOut()}
                      className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Sair
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              {/* Spacer for left alignment */}
              <div className="flex-1" />

              {/* Centered Top Nav */}
              <div className="flex-1 flex justify-center">
                <TopNav />
              </div>

              {/* User Profile & Actions */}
              <div className="flex items-center gap-4 flex-1 justify-end">
                <GlobalSearch />
                <NotificationsDropdown />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Avatar className="h-10 w-10 border-2 border-white shadow-sm cursor-pointer hover:scale-105 transition-transform">
                      <AvatarImage src={avatarUrl} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {user.email?.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                      onClick={() => navigate('/settings')}
                      className="cursor-pointer"
                    >
                      <User className="mr-2 h-4 w-4" />
                      Minha conta
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => signOut()}
                      className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Sair
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          )}
        </div>

        <div className={cn(
          "container mx-auto max-w-7xl animate-fade-in",
          isMobile ? "px-4 pb-20" : "px-8 pb-10"
        )}>
          <Outlet />
        </div>
      </main>
      {isMobile && <BottomNav />}
    </div>
  )
}
