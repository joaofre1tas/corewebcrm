# Análise de Validação de Entrada - Relatório de Segurança

## Resumo Executivo

Este documento apresenta uma análise completa das validações de entrada em todo o código frontend, identificando vulnerabilidades, pontos de melhoria e sugerindo implementações robustas de validação.

---

## 1. PONTOS CRÍTICOS (Alta Prioridade)

### 1.1 Página de Login (`src/pages/Login.tsx`)

**Problemas Identificados:**
- ❌ **SEM VALIDAÇÃO DE EMAIL**: Apenas `type="email"` do HTML (fácil de burlar)
- ❌ **SEM VALIDAÇÃO DE SENHA**: Apenas `required` do HTML
- ❌ **SEM VALIDAÇÃO DE FORMATO**: Nenhuma validação de formato de email
- ❌ **SEM LIMITE DE TENTATIVAS**: Risco de força bruta

**Riscos:**
- Entrada de emails inválidos
- Senhas muito curtas ou fracas
- Ataques de força bruta
- Injeção de SQL (mitigado pelo Supabase, mas ainda arriscado)

**Recomendações:**
```typescript
import * as z from 'zod'

const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'E-mail é obrigatório')
    .email('E-mail inválido')
    .max(255, 'E-mail muito longo')
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(6, 'Senha deve ter no mínimo 6 caracteres')
    .max(128, 'Senha muito longa'),
})
```

### 1.2 ProfileForm (`src/components/ProfileForm.tsx`)

**Problemas Identificados:**
- ❌ **SEM VALIDAÇÃO DE NOME**: Campo `fullName` sem validação
- ❌ **SEM LIMITE DE TAMANHO**: Nome pode ser extremamente longo
- ❌ **SEM VALIDAÇÃO DE URL DE AVATAR**: URL pode ser maliciosa

**Riscos:**
- Strings extremamente longas causando problemas de armazenamento
- URLs maliciosas em avatares (XSS potencial)
- Caracteres especiais não tratados

**Recomendações:**
```typescript
const profileSchema = z.object({
  fullName: z
    .string()
    .min(2, 'Nome deve ter pelo menos 2 caracteres')
    .max(100, 'Nome muito longo')
    .regex(/^[a-zA-ZÀ-ÿ\s]+$/, 'Nome contém caracteres inválidos')
    .trim(),
  avatarUrl: z
    .string()
    .url('URL inválida')
    .max(500, 'URL muito longa')
    .refine(
      (url) => {
        try {
          const parsed = new URL(url)
          return ['http:', 'https:'].includes(parsed.protocol)
        } catch {
          return false
        }
      },
      { message: 'URL deve usar HTTP ou HTTPS' }
    )
    .optional(),
})
```

### 1.3 SecurityForm (`src/components/SecurityForm.tsx`)

**Problemas Identificados:**
- ⚠️ **VALIDAÇÃO BÁSICA APENAS**: Mínimo de 6 caracteres (muito fraco)
- ❌ **SEM VALIDAÇÃO DE COMPLEXIDADE**: Não exige números, letras maiúsculas, etc.
- ❌ **SEM LIMITE MÁXIMO**: Senha pode ser extremamente longa
- ❌ **SEM USO DE ZOD**: Validação manual vulnerável

**Riscos:**
- Senhas fracas facilmente quebráveis
- Senhas extremamente longas podem causar problemas

**Recomendações:**
```typescript
const passwordSchema = z
  .string()
  .min(8, 'Senha deve ter no mínimo 8 caracteres')
  .max(128, 'Senha muito longa')
  .regex(/[a-z]/, 'Senha deve conter pelo menos uma letra minúscula')
  .regex(/[A-Z]/, 'Senha deve conter pelo menos uma letra maiúscula')
  .regex(/[0-9]/, 'Senha deve conter pelo menos um número')
  .regex(/[^a-zA-Z0-9]/, 'Senha deve conter pelo menos um caractere especial')

const securitySchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'As senhas não coincidem',
    path: ['confirmPassword'],
  })
```

### 1.4 PublicShareDialog (`src/components/PublicShareDialog.tsx`)

**Problemas Identificados:**
- ❌ **SEM VALIDAÇÃO DE SENHA**: Campo de senha sem validação
- ❌ **SEM LIMITE DE TAMANHO**: Senha pode ser muito longa

**Recomendações:**
```typescript
const sharePasswordSchema = z
  .string()
  .min(4, 'Senha deve ter no mínimo 4 caracteres')
  .max(100, 'Senha muito longa')
  .optional()
  .or(z.literal(''))
```

---

## 2. FORMULÁRIOS COM VALIDAÇÃO PARCIAL (Média Prioridade)

### 2.1 AddClientDialog / EditClientDialog

**Validações Existentes:**
- ✅ Nome: mínimo 2 caracteres
- ✅ Email: validação de formato (quando preenchido)
- ✅ Tipo e Status: enum validado

**Problemas Identificados:**
- ❌ **URLs SEM VALIDAÇÃO**: `website`, `visual_id_link`, `general_drive_link`, `access_doc_link`
- ❌ **INSTAGRAM SEM VALIDAÇÃO**: Apenas string opcional
- ❌ **WHATSAPP SEM VALIDAÇÃO**: Apenas máscara visual
- ❌ **CPF/CNPJ SEM VALIDAÇÃO**: Sem validação de formato ou dígitos verificadores
- ❌ **SEM LIMITE DE TAMANHO**: Campos podem ser muito longos

**Recomendações:**
```typescript
const clientSchema = z.object({
  name: z
    .string()
    .min(2, 'Nome deve ter pelo menos 2 caracteres')
    .max(200, 'Nome muito longo')
    .trim(),
  website: z
    .string()
    .url('URL inválida')
    .max(500, 'URL muito longa')
    .optional()
    .or(z.literal('')),
  instagram: z
    .string()
    .regex(/^@?[a-zA-Z0-9._]{1,30}$/, 'Instagram inválido')
    .max(31, 'Instagram muito longo')
    .optional()
    .or(z.literal('')),
  whatsapp: z
    .string()
    .regex(/^\(\d{2}\)\s\d{4,5}-\d{4}$/, 'WhatsApp inválido')
    .optional()
    .or(z.literal('')),
  billing_cpf_cnpj: z
    .string()
    .refine(
      (val) => {
        if (!val || val.trim() === '') return true
        const clean = val.replace(/\D/g, '')
        // CPF: 11 dígitos, CNPJ: 14 dígitos
        return clean.length === 11 || clean.length === 14
      },
      { message: 'CPF/CNPJ inválido' }
    )
    .optional()
    .or(z.literal('')),
  billing_email: z
    .string()
    .email('E-mail inválido')
    .max(255, 'E-mail muito longo')
    .toLowerCase()
    .optional()
    .or(z.literal('')),
  // ... outros campos com max() apropriado
})
```

### 2.2 AddJobDialog / EditJobDialog

**Validações Existentes:**
- ✅ Título: mínimo 2 caracteres
- ✅ Valor: mínimo 0.01
- ✅ Datas: validações condicionais (refine)
- ✅ Tipos: enums validados

**Problemas Identificados:**
- ❌ **SEM LIMITE MÁXIMO DE VALOR**: Pode aceitar valores absurdamente altos
- ❌ **SEM LIMITE DE TAMANHO DE TÍTULO**: Pode ser muito longo
- ❌ **DESCRIÇÃO SEM LIMITE**: Texto pode ser extremamente longo
- ❌ **CONTRACT_LINK SEM VALIDAÇÃO DE URL**: Aceita qualquer string

**Recomendações:**
```typescript
const jobSchema = z
  .object({
    title: z
      .string()
      .min(2, 'O título é obrigatório')
      .max(200, 'Título muito longo')
      .trim(),
    value: z
      .coerce
      .number()
      .min(0.01, 'O valor deve ser maior que zero')
      .max(999999999.99, 'Valor muito alto'),
    description: z
      .string()
      .max(5000, 'Descrição muito longa')
      .optional(),
    contractLink: z
      .string()
      .url('URL inválida')
      .max(500, 'URL muito longa')
      .optional()
      .or(z.literal('')),
    discountPercent: z
      .coerce
      .number()
      .min(0, 'Desconto não pode ser negativo')
      .max(100, 'Desconto não pode ser maior que 100%')
      .optional(),
    // ... outros campos
  })
  // ... refines existentes
```

### 2.3 AddTaskDialog / EditTaskDialog

**Validações Existentes:**
- ✅ Título: mínimo 2 caracteres
- ✅ Data: obrigatória
- ✅ Hora: regex validando formato
- ✅ Recorrência: validação condicional

**Problemas Identificados:**
- ❌ **SEM LIMITE DE TAMANHO DE TÍTULO**: Pode ser muito longo
- ❌ **DESCRIÇÃO SEM LIMITE**: Texto pode ser extremamente longo
- ❌ **INTERVALO DE RECORRÊNCIA SEM LIMITE MÁXIMO**: Pode ser muito alto

**Recomendações:**
```typescript
const taskSchema = z
  .object({
    title: z
      .string()
      .min(2, 'O título é obrigatório')
      .max(200, 'Título muito longo')
      .trim(),
    description: z
      .string()
      .max(2000, 'Descrição muito longa')
      .optional(),
    recurrenceInterval: z
      .coerce
      .number()
      .min(1, 'Intervalo deve ser pelo menos 1')
      .max(365, 'Intervalo máximo é 365 dias')
      .optional(),
    // ... outros campos
  })
```

### 2.4 AddExpenseDialog / EditExpenseDialog

**Validações Existentes:**
- ✅ Nome: mínimo 2 caracteres
- ✅ Valor: validação de número positivo
- ✅ Categoria: obrigatória
- ✅ Datas condicionais

**Problemas Identificados:**
- ❌ **SEM LIMITE MÁXIMO DE VALOR**: Pode aceitar valores absurdamente altos
- ❌ **SEM LIMITE DE TAMANHO DE NOME**: Pode ser muito longo
- ❌ **DESCRIÇÃO SEM LIMITE**: Texto pode ser extremamente longo
- ❌ **VALIDAÇÃO DE VALOR VULNERÁVEL**: Parse manual pode falhar

**Recomendações:**
```typescript
const expenseSchema = z
  .object({
    name: z
      .string()
      .min(2, 'O nome é obrigatório')
      .max(200, 'Nome muito longo')
      .trim(),
    value: z
      .string()
      .min(1, 'O valor é obrigatório')
      .refine(
        (val) => {
          const num = parseFloat(val.replace(/[^\d,]/g, '').replace(',', '.'))
          return !isNaN(num) && num > 0 && num <= 999999999.99
        },
        { message: 'Valor inválido (máximo: R$ 999.999.999,99)' }
      ),
    description: z
      .string()
      .max(2000, 'Descrição muito longa')
      .optional(),
    // ... outros campos
  })
```

---

## 3. ENTRADAS DE ARQUIVO (Média Prioridade)

### 3.1 Upload de Arquivos (`src/stores/useCRMStore.tsx` - `uploadJobFile`)

**Validações Existentes:**
- ✅ Tamanho máximo: 5MB
- ✅ Tipos permitidos: lista de MIME types
- ✅ Validação de autenticação

**Problemas Identificados:**
- ⚠️ **VALIDAÇÃO DE EXTENSÃO BASEADA EM NOME**: `file.name.split('.').pop()` é inseguro
- ❌ **SEM VALIDAÇÃO DE CONTEÚDO REAL**: Apenas MIME type (pode ser falsificado)
- ❌ **SEM VALIDAÇÃO DE NOME DE ARQUIVO**: Pode conter caracteres perigosos
- ❌ **SEM LIMITE DE QUANTIDADE DE ARQUIVOS**: Usuário pode fazer upload de muitos arquivos

**Recomendações:**
```typescript
const uploadJobFile = async (jobId: string, file: File): Promise<JobFile> => {
  if (!user?.id) throw new Error('User not authenticated')

  // Validar tamanho
  const MAX_SIZE = 5 * 1024 * 1024 // 5MB
  if (file.size > MAX_SIZE) {
    throw new Error('Arquivo muito grande. Tamanho máximo: 5MB')
  }
  if (file.size === 0) {
    throw new Error('Arquivo vazio')
  }

  // Validar nome do arquivo
  const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  if (sanitizedFileName.length > 255) {
    throw new Error('Nome do arquivo muito longo')
  }

  // Validar tipo MIME
  const allowedTypes = [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ]
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Tipo de arquivo não permitido')
  }

  // Validar extensão baseada no nome (backup)
  const allowedExtensions = ['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx', '.xls', '.xlsx']
  const fileExt = '.' + file.name.split('.').pop()?.toLowerCase()
  if (!allowedExtensions.includes(fileExt)) {
    throw new Error('Extensão de arquivo não permitida')
  }

  // ... resto do código
}
```

### 3.2 Upload de Avatar (`src/components/ProfileForm.tsx`)

**Problemas Identificados:**
- ✅ Validação de tipo de arquivo (image/*)
- ✅ Tamanho máximo: 5MB
- ❌ **SEM VALIDAÇÃO DE DIMENSÕES**: Imagem pode ser muito grande
- ❌ **SEM VALIDAÇÃO DE FORMATO REAL**: Apenas MIME type

**Recomendações:**
```typescript
const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
  const file = event.target.files?.[0]
  if (!file || !user) return

  // Validações básicas
  if (!file.type.startsWith('image/')) {
    toast.error('Por favor, selecione um arquivo de imagem.')
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    toast.error('A imagem deve ter no máximo 5MB.')
    return
  }

  // Validar dimensões da imagem
  return new Promise<void>((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    
    img.onload = () => {
      URL.revokeObjectURL(url)
      const MAX_DIMENSION = 2000 // pixels
      if (img.width > MAX_DIMENSION || img.height > MAX_DIMENSION) {
        reject(new Error(`Dimensões muito grandes. Máximo: ${MAX_DIMENSION}x${MAX_DIMENSION}px`))
        return
      }
      // Continuar com o processamento...
      resolve()
    }
    
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Arquivo de imagem inválido'))
    }
    
    img.src = url
  })
}
```

---

## 4. PARÂMETROS DE URL E ROTAS (Alta Prioridade)

### 4.1 PublicJobView (`src/pages/PublicJobView.tsx`)

**Problemas Identificados:**
- ❌ **TOKEN SEM VALIDAÇÃO**: `useParams<{ token: string }>()` aceita qualquer string
- ❌ **SEM VALIDAÇÃO DE FORMATO UUID**: Token deveria ser UUID válido
- ❌ **SENHA SEM VALIDAÇÃO**: Campo de senha sem limites

**Recomendações:**
```typescript
import { z } from 'zod'

const tokenSchema = z.string().uuid('Token inválido')

export default function PublicJobView() {
  const { token: rawToken } = useParams<{ token: string }>()
  
  // Validar token
  const tokenResult = tokenSchema.safeParse(rawToken)
  if (!tokenResult.success || !rawToken) {
    return <ErrorComponent message="Token inválido" />
  }
  
  const token = tokenResult.data
  // ... resto do código
}
```

### 4.2 ClientDetail / JobDetail

**Problemas Identificados:**
- ❌ **ID SEM VALIDAÇÃO**: `useParams<{ id: string }>()` aceita qualquer string
- ❌ **SEM VALIDAÇÃO DE FORMATO UUID**: IDs deveriam ser UUIDs válidos

**Recomendações:**
```typescript
const idSchema = z.string().uuid('ID inválido')

export default function ClientDetail() {
  const { id: rawId } = useParams<{ id: string }>()
  
  const idResult = idSchema.safeParse(rawId)
  if (!idResult.success || !rawId) {
    return <NotFound />
  }
  
  const id = idResult.data
  // ... resto do código
}
```

---

## 5. COMENTÁRIOS E TEXTOS LIVRES (Média Prioridade)

### 5.1 JobComments (`src/components/JobCommentsSection.tsx`)

**Problemas Identificados:**
- ❌ **SEM LIMITE DE TAMANHO**: Comentários podem ser extremamente longos
- ❌ **SEM VALIDAÇÃO DE CONTEÚDO**: Aceita qualquer texto
- ❌ **SEM SANITIZAÇÃO**: Risco de XSS se renderizado sem sanitização

**Recomendações:**
```typescript
const commentSchema = z
  .string()
  .min(1, 'Comentário não pode estar vazio')
  .max(5000, 'Comentário muito longo (máximo: 5000 caracteres)')
  .trim()

// No componente:
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()
  
  const validationResult = commentSchema.safeParse(newComment)
  if (!validationResult.success) {
    toast.error(validationResult.error.errors[0].message)
    return
  }
  
  const sanitizedComment = validationResult.data
  // ... resto do código
}
```

**Nota:** Se comentários forem renderizados como HTML, usar biblioteca de sanitização como `DOMPurify`.

---

## 6. BUSCA E FILTROS (Baixa Prioridade)

### 6.1 GlobalSearch (`src/components/GlobalSearch.tsx`)

**Problemas Identificados:**
- ⚠️ **SEM LIMITE DE TAMANHO**: Query pode ser muito longa
- ✅ Busca é feita em memória (seguro)
- ✅ Debounce implementado (bom)

**Recomendações:**
```typescript
const MAX_SEARCH_LENGTH = 200

const handleSearch = (value: string) => {
  if (value.length > MAX_SEARCH_LENGTH) {
    toast.error('Termo de busca muito longo')
    return
  }
  setQuery(value)
}
```

---

## 7. RECOMENDAÇÕES GERAIS

### 7.1 Padrão de Validação Recomendado

1. **Sempre usar Zod para validação**
2. **Aplicar validação no cliente E no servidor**
3. **Limitar tamanhos de todos os campos de texto**
4. **Sanitizar entradas antes de armazenar**
5. **Validar formatos (email, URL, telefone, etc.)**
6. **Validar limites numéricos (mínimo e máximo)**
7. **Validar enumerações com z.enum()**
8. **Usar .trim() em strings para remover espaços**
9. **Validar UUIDs em parâmetros de URL**
10. **Implementar rate limiting em formulários críticos**

### 7.2 Funções Utilitárias Recomendadas

Criar arquivo `src/lib/validation.ts`:

```typescript
import { z } from 'zod'

// Validações reutilizáveis
export const emailSchema = z
  .string()
  .email('E-mail inválido')
  .max(255, 'E-mail muito longo')
  .toLowerCase()
  .trim()

export const urlSchema = z
  .string()
  .url('URL inválida')
  .max(500, 'URL muito longa')
  .refine(
    (url) => {
      try {
        const parsed = new URL(url)
        return ['http:', 'https:'].includes(parsed.protocol)
      } catch {
        return false
      }
    },
    { message: 'URL deve usar HTTP ou HTTPS' }
  )

export const uuidSchema = z.string().uuid('ID inválido')

export const cpfCnpjSchema = z
  .string()
  .refine(
    (val) => {
      if (!val || val.trim() === '') return true
      const clean = val.replace(/\D/g, '')
      return clean.length === 11 || clean.length === 14
    },
    { message: 'CPF/CNPJ inválido' }
  )
  .optional()

export const whatsappSchema = z
  .string()
  .regex(/^\(\d{2}\)\s\d{4,5}-\d{4}$/, 'WhatsApp inválido')
  .optional()

export const instagramSchema = z
  .string()
  .regex(/^@?[a-zA-Z0-9._]{1,30}$/, 'Instagram inválido')
  .max(31)
  .optional()
```

---

## 8. PRIORIZAÇÃO DE IMPLEMENTAÇÃO

### Prioridade Alta (Implementar Imediatamente)
1. ✅ Validação de login (email e senha)
2. ✅ Validação de IDs em parâmetros de URL (UUID)
3. ✅ Validação de senhas (complexidade)
4. ✅ Limites de tamanho em todos os campos de texto

### Prioridade Média (Implementar em Breve)
1. ✅ Validação de URLs
2. ✅ Validação de CPF/CNPJ
3. ✅ Validação de WhatsApp e Instagram
4. ✅ Limites de valores monetários
5. ✅ Validação de uploads de arquivo (nome, dimensões)

### Prioridade Baixa (Melhorias Futuras)
1. ✅ Validação de comentários
2. ✅ Sanitização de HTML
3. ✅ Rate limiting
4. ✅ Validação de dimensões de imagens

---

## 9. CONCLUSÃO

O código atual possui validações básicas em muitos formulários, mas há lacunas significativas que podem ser exploradas. A implementação das recomendações deste documento aumentará significativamente a segurança e robustez da aplicação.

**Pontos Críticos a Corrigir Imediatamente:**
- Login sem validação adequada
- Parâmetros de URL sem validação
- Campos de texto sem limites de tamanho
- Senhas fracas
- Uploads de arquivo com validação incompleta

