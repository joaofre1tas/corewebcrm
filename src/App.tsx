import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import Layout from './components/Layout'
import Index from './pages/Index'
import Clients from './pages/Clients'
import ClientDetail from './pages/ClientDetail'
import Jobs from './pages/Jobs'
import JobDetail from './pages/JobDetail'
import Tasks from './pages/Tasks'
import Expenses from './pages/Expenses'
import Analysis from './pages/Analysis'
import Activities from './pages/Activities'
import Settings from './pages/Settings'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import PublicJobView from './pages/PublicJobView'
import { CRMProvider } from './stores/useCRMStore'
import { AuthProvider } from './components/AuthProvider'
import { ThemeProvider } from 'next-themes'

const App = () => {
  useEffect(() => {
    document.title = 'CoreWeb'
  }, [])

  return (
    <BrowserRouter
      future={{ v7_startTransition: false, v7_relativeSplatPath: false }}
    >
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AuthProvider>
            <CRMProvider>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/public/project/:token" element={<PublicJobView />} />
                <Route element={<Layout />}>
                  <Route path="/" element={<Index />} />
                  <Route path="/dashboard" element={<Analysis />} />
                  <Route path="/clientes" element={<Clients />} />
                  <Route path="/clientes/:id" element={<ClientDetail />} />
                  <Route path="/projetos" element={<Jobs />} />
                  <Route path="/projetos/:id" element={<JobDetail />} />
                  <Route path="/tarefas" element={<Tasks />} />
                  <Route path="/despesas" element={<Expenses />} />
                  <Route path="/atividades" element={<Activities />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </CRMProvider>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
