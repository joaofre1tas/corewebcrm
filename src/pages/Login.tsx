import { useState } from 'react'
import { useAuth } from '@/components/AuthProvider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const translateError = (errorMessage: string): string => {
    const errorLower = errorMessage.toLowerCase()
    
    if (errorLower.includes('failed to fetch') || errorLower.includes('network error') || errorLower.includes('fetch')) {
      return 'Erro de conexão. Verifique sua internet e tente novamente.'
    }
    
    if (errorLower.includes('invalid login credentials') || errorLower.includes('invalid credentials')) {
      return 'E-mail ou senha incorretos.'
    }
    
    if (errorLower.includes('email not confirmed')) {
      return 'E-mail não confirmado. Verifique sua caixa de entrada.'
    }
    
    if (errorLower.includes('user already registered') || errorLower.includes('already registered')) {
      return 'Este e-mail já está cadastrado.'
    }
    
    if (errorLower.includes('password')) {
      return 'Erro na senha. Verifique e tente novamente.'
    }
    
    // Retornar mensagem original se não houver tradução específica
    return errorMessage
  }

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    if (isSignUp) {
      const { error } = await signUp(email, password)
      if (error) {
        const translatedError = translateError(error.message)
        toast.error('Erro ao criar conta: ' + translatedError)
      } else {
        toast.success('Verifique seu e-mail para confirmar o cadastro!')
      }
    } else {
      const { error } = await signIn(email, password)
      if (error) {
        const translatedError = translateError(error.message)
        toast.error('Erro ao entrar: ' + translatedError)
      } else {
        toast.success('Bem-vindo de volta!')
        navigate('/')
      }
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-4">
      <Card className="w-full max-w-md border border-border/50 shadow-2xl bg-card">
        <CardHeader className="text-center space-y-4 pt-10 pb-6">
          <div className="h-16 w-16 bg-black dark:bg-white text-white dark:text-black rounded-2xl flex items-center justify-center text-2xl font-bold mx-auto shadow-lg">
            C
          </div>
          <div className="space-y-2">
            <CardTitle className="text-3xl font-bold text-foreground">CoreWeb</CardTitle>
            <CardDescription className="text-base text-muted-foreground">
              {isSignUp
                ? 'Crie sua conta para gerenciar seu estúdio'
                : 'Faça login para acessar seu dashboard'}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-6 md:px-8 pb-6">
          <form onSubmit={handleAuth} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold text-foreground">
                E-mail
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="voce@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 bg-background border-2 border-input focus:border-black dark:focus:border-white focus-visible:ring-0 transition-colors"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-semibold text-foreground">
                Senha
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-11 bg-background border-2 border-input focus:border-black dark:focus:border-white focus-visible:ring-0 transition-colors"
                disabled={loading}
              />
            </div>
            <Button
              className="w-full h-12 mt-6 bg-black dark:bg-white text-white dark:text-black hover:bg-black/90 dark:hover:bg-white/90 font-semibold shadow-md hover:shadow-lg transition-all"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isSignUp ? 'Criando conta...' : 'Entrando...'}
                </>
              ) : (
                isSignUp ? 'Criar Conta' : 'Entrar'
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center pb-8 pt-2">
          <Button
            variant="link"
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            disabled={loading}
          >
            {isSignUp ? 'Já tem uma conta? Entrar' : 'Não tem uma conta? Criar'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
