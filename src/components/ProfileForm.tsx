import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/components/AuthProvider'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { toast } from 'sonner'
import { Loader2, Save, User, Upload, Image as ImageIcon } from 'lucide-react'
import { ImageCropper } from '@/components/ImageCropper'

export function ProfileForm() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [fullName, setFullName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')

  // Cropper State
  const [cropOpen, setCropOpen] = useState(false)
  const [cropImage, setCropImage] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (user) {
      fetchProfile()
    }
  }, [user])

  const fetchProfile = async () => {
    if (!user) return
    setLoading(true)

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      if (data) {
        setFullName(data.full_name || '')
        setAvatarUrl(data.avatar_url || '')
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
      toast.error('Erro ao carregar perfil.')
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    if (!file || !user) return

    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione um arquivo de imagem.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB.')
      return
    }

    // Read file for cropping
    const reader = new FileReader()
    reader.onload = () => {
      setCropImage(reader.result as string)
      setCropOpen(true)
    }
    reader.readAsDataURL(file)

    // Reset input to allow selecting the same file again if needed
    event.target.value = ''
  }

  const handleCropComplete = async (croppedBlob: Blob) => {
    if (!user) return
    setCropOpen(false)
    setUploading(true)

    try {
      // Upload blob to Supabase
      const fileExt = 'jpg'
      const fileName = `${user.id}/${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, croppedBlob, {
          upsert: true,
          contentType: 'image/jpeg',
        })

      if (uploadError) throw uploadError

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(fileName)

      setAvatarUrl(publicUrl)

      // Update profile immediately with new avatar
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          avatar_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)

      if (updateError) throw updateError

      toast.success('Foto de perfil atualizada!')
    } catch (error) {
      console.error('Error uploading avatar:', error)
      toast.error('Erro ao fazer upload da imagem.')
    } finally {
      setUploading(false)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setSaving(true)
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        full_name: fullName,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      })

      if (error) throw error
      toast.success('Perfil salvo com sucesso!')
    } catch (error) {
      console.error('Error updating profile:', error)
      toast.error('Erro ao salvar perfil.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <Card className="shadow-subtle">
        <CardHeader>
          <CardTitle>Carregando perfil...</CardTitle>
          <CardDescription>Por favor aguarde.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <form onSubmit={handleUpdateProfile}>
        <Card className="shadow-subtle">
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              <CardTitle>Informações do Perfil</CardTitle>
            </div>
            <CardDescription>
              Atualize seu nome e foto de perfil.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="space-y-4 flex flex-col items-center min-w-[120px]">
                <div className="relative group">
                  <Avatar className="h-32 w-32 border-4 border-background shadow-md">
                    <AvatarImage
                      src={avatarUrl}
                      alt={fullName}
                      className="object-cover"
                    />
                    <AvatarFallback className="text-3xl bg-secondary">
                      {fullName ? (
                        fullName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .substring(0, 2)
                          .toUpperCase()
                      ) : (
                        <User className="h-12 w-12 opacity-50" />
                      )}
                    </AvatarFallback>
                  </Avatar>
                  <div
                    className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-8 w-8 text-white" />
                  </div>
                </div>

                <div className="flex flex-col items-center gap-2 w-full">
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={uploading}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <Loader2 className="h-3 w-3 animate-spin mr-2" />
                    ) : (
                      <ImageIcon className="h-3 w-3 mr-2" />
                    )}
                    {uploading ? 'Enviando...' : 'Alterar Foto'}
                  </Button>
                  <p className="text-[10px] text-muted-foreground text-center">
                    Máx 5MB. JPG, PNG, WEBP.
                  </p>
                </div>
              </div>

              <div className="flex-1 space-y-4 w-full">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    value={user?.email || ''}
                    disabled
                    className="bg-muted text-muted-foreground"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="fullName">Nome Completo</Label>
                  <Input
                    id="fullName"
                    placeholder="Seu nome"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="avatarUrl">URL do Avatar</Label>
                  <Input
                    id="avatarUrl"
                    placeholder="https://exemplo.com/foto.jpg"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    className="text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Você pode fazer upload de uma imagem ou colar um link
                    direto.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-end border-t bg-muted/20 p-4">
            <Button type="submit" disabled={saving || uploading}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Salvar Perfil
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>

      <ImageCropper
        open={cropOpen}
        onOpenChange={setCropOpen}
        imageSrc={cropImage}
        onCropComplete={handleCropComplete}
      />
    </>
  )
}
