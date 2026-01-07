import { useState, useEffect } from 'react'
import { Search, User, Briefcase, DollarSign, Receipt, CheckSquare, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { cn } from '@/lib/utils'
import useCRMStore from '@/stores/useCRMStore'
import { searchAll, SearchResult } from '@/utils/search'
import { useNavigate } from 'react-router-dom'
import { useDebounce } from '@/hooks/use-debounce'

export function GlobalSearch() {
  const { clients, jobs, payments, expenses, tasks } = useCRMStore()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const navigate = useNavigate()
  const debouncedQuery = useDebounce(query, 300)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(true)
      }
      if (e.key === 'Escape' && open) {
        setOpen(false)
        setQuery('')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])


  useEffect(() => {
    if (debouncedQuery.trim().length > 0) {
      setIsSearching(true)
      const searchResults = searchAll(debouncedQuery, clients, jobs, payments, expenses, tasks)
      const allResults = [
        ...searchResults.clients,
        ...searchResults.jobs,
        ...searchResults.payments,
        ...searchResults.expenses,
        ...searchResults.tasks,
      ]
      setResults(allResults)
      setIsSearching(false)
    } else {
      setResults([])
      setIsSearching(false)
    }
  }, [debouncedQuery, clients, jobs, payments, expenses, tasks])

  const handleResultClick = (result: SearchResult) => {
    setOpen(false)
    setQuery('')

    switch (result.type) {
      case 'client':
        navigate(`/clientes/${result.id}`)
        break
      case 'job':
        navigate('/projetos')
        break
      case 'payment':
        navigate(`/clientes/${result.entity.clientId}`)
        break
      case 'expense':
        navigate('/despesas')
        break
      case 'task':
        navigate('/tarefas')
        break
    }
  }

  const getResultIcon = (type: SearchResult['type']) => {
    switch (type) {
      case 'client':
        return <User className="h-4 w-4" />
      case 'job':
        return <Briefcase className="h-4 w-4" />
      case 'payment':
        return <DollarSign className="h-4 w-4" />
      case 'expense':
        return <Receipt className="h-4 w-4" />
      case 'task':
        return <CheckSquare className="h-4 w-4" />
    }
  }

  const getResultTypeLabel = (type: SearchResult['type']) => {
    switch (type) {
      case 'client':
        return 'Cliente'
      case 'job':
        return 'Projeto'
      case 'payment':
        return 'Pagamento'
      case 'expense':
        return 'Despesa'
      case 'task':
        return 'Tarefa'
    }
  }

  // Group results by type
  const groupedResults = {
    clients: results.filter((r) => r.type === 'client'),
    jobs: results.filter((r) => r.type === 'job'),
    payments: results.filter((r) => r.type === 'payment'),
    expenses: results.filter((r) => r.type === 'expense'),
    tasks: results.filter((r) => r.type === 'task'),
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        className="!rounded-full !h-10 !w-10 !bg-white dark:!bg-card !shadow-sm !border hover:!bg-muted hover:!text-foreground relative"
      >
        <Search className="h-4 w-4" />
      </Button>
      <CommandDialog open={open} onOpenChange={(isOpen) => {
        setOpen(isOpen)
        if (!isOpen) {
          setQuery('')
          setResults([])
        }
      }}>
        <CommandInput 
          placeholder="Buscar clientes, projetos, pagamentos..." 
          value={query} 
          onValueChange={(value) => {
            setQuery(value)
          }}
        />
        <CommandList shouldFilter={false}>
          {isSearching ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : query.trim().length === 0 ? (
            <CommandEmpty>Digite para buscar...</CommandEmpty>
          ) : results.length === 0 ? (
            <CommandEmpty>Nenhum resultado encontrado para &quot;{query}&quot;</CommandEmpty>
          ) : (
            <>
              {groupedResults.clients.length > 0 && (
                <CommandGroup heading="Clientes">
                  {groupedResults.clients.map((result) => (
                    <CommandItem
                      key={`${result.type}-${result.id}`}
                      onSelect={() => handleResultClick(result)}
                      className="flex items-center gap-3"
                    >
                      {getResultIcon(result.type)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{result.title}</p>
                          <span className="text-xs text-muted-foreground">
                            {getResultTypeLabel(result.type)}
                          </span>
                        </div>
                        {result.subtitle && (
                          <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {groupedResults.jobs.length > 0 && (
                <CommandGroup heading="Projetos">
                  {groupedResults.jobs.map((result) => (
                    <CommandItem
                      key={`${result.type}-${result.id}`}
                      onSelect={() => handleResultClick(result)}
                      className="flex items-center gap-3"
                    >
                      {getResultIcon(result.type)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{result.title}</p>
                          <span className="text-xs text-muted-foreground">
                            {getResultTypeLabel(result.type)}
                          </span>
                        </div>
                        {result.subtitle && (
                          <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {groupedResults.payments.length > 0 && (
                <CommandGroup heading="Pagamentos">
                  {groupedResults.payments.map((result) => (
                    <CommandItem
                      key={`${result.type}-${result.id}`}
                      onSelect={() => handleResultClick(result)}
                      className="flex items-center gap-3"
                    >
                      {getResultIcon(result.type)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{result.title}</p>
                          <span className="text-xs text-muted-foreground">
                            {getResultTypeLabel(result.type)}
                          </span>
                        </div>
                        {result.subtitle && (
                          <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {groupedResults.expenses.length > 0 && (
                <CommandGroup heading="Despesas">
                  {groupedResults.expenses.map((result) => (
                    <CommandItem
                      key={`${result.type}-${result.id}`}
                      onSelect={() => handleResultClick(result)}
                      className="flex items-center gap-3"
                    >
                      {getResultIcon(result.type)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{result.title}</p>
                          <span className="text-xs text-muted-foreground">
                            {getResultTypeLabel(result.type)}
                          </span>
                        </div>
                        {result.subtitle && (
                          <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {groupedResults.tasks.length > 0 && (
                <CommandGroup heading="Tarefas">
                  {groupedResults.tasks.map((result) => (
                    <CommandItem
                      key={`${result.type}-${result.id}`}
                      onSelect={() => handleResultClick(result)}
                      className="flex items-center gap-3"
                    >
                      {getResultIcon(result.type)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{result.title}</p>
                          <span className="text-xs text-muted-foreground">
                            {getResultTypeLabel(result.type)}
                          </span>
                        </div>
                        {result.subtitle && (
                          <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  )
}

