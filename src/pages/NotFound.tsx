import { useLocation, Link } from 'react-router-dom'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { FileQuestion } from 'lucide-react'

const NotFound = () => {
  const location = useLocation()

  useEffect(() => {
    console.error(
      'Erro 404: Usuário tentou acessar rota inexistente:',
      location.pathname,
    )
  }, [location.pathname])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 text-center">
      <div className="bg-muted/30 p-6 rounded-full mb-6">
        <FileQuestion className="h-12 w-12 text-muted-foreground" />
      </div>
      <h1 className="text-4xl font-light tracking-tight mb-2">
        Página não encontrada
      </h1>
      <p className="text-muted-foreground mb-8 max-w-md">
        Desculpe, não conseguimos encontrar a página que você está procurando.
        Ela pode ter sido movida ou excluída.
      </p>
      <Button asChild className="rounded-full px-8">
        <Link to="/">Voltar para o Início</Link>
      </Button>
    </div>
  )
}

export default NotFound
