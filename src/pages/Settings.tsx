import { Separator } from '@/components/ui/separator'
import { ProfileForm } from '@/components/ProfileForm'
import { SecurityForm } from '@/components/SecurityForm'

export default function Settings() {
  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto pb-10">
      <div>
        <h2 className="text-3xl font-light tracking-tight">
          Configurações da Conta
        </h2>
        <p className="text-muted-foreground">
          Gerencie suas informações pessoais e segurança.
        </p>
      </div>

      <Separator />

      <div className="grid gap-8">
        <ProfileForm />
        <SecurityForm />
      </div>
    </div>
  )
}
