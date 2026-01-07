# Análise de Sistema de Logging - Relatório de Segurança

## Resumo Executivo

Este documento apresenta uma análise completa do sistema de logging da aplicação, identificando pontos fortes, vulnerabilidades relacionadas à segurança e privacidade, e sugerindo melhorias para implementar um sistema de logging abrangente mas seguro.

---

## 1. STATUS ATUAL DO SISTEMA DE LOGGING

### 1.1 Visão Geral

**Avaliação:** 🟡 **INCOMPLETO E COM VULNERABILIDADES DE SEGURANÇA**

O projeto possui um sistema de logging parcial, com uma estrutura básica de auditoria através da tabela `activities`, mas apresenta lacunas significativas em eventos críticos e vulnerabilidades relacionadas ao registro de dados sensíveis.

---

## 2. COMPONENTES DO SISTEMA DE LOGGING

### 2.1 Sistema de Atividades (Activities Table)

**Status:** ✅ **IMPLEMENTADO PARCIALMENTE**

O projeto possui uma tabela `activities` para registro de auditoria:

```sql
-- supabase/migrations/20251227000000_add_activities_table.sql
CREATE TABLE IF NOT EXISTS public.activities (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    type TEXT NOT NULL, -- 'client_created', 'client_updated', etc.
    entity_type TEXT NOT NULL, -- 'client', 'payment', 'job', etc.
    entity_id UUID NOT NULL,
    description TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);
```

**Análise:**
- ✅ Tabela criada com estrutura adequada
- ✅ RLS habilitado (usuários só veem suas próprias atividades)
- ✅ Imutável (sem UPDATE/DELETE policies)
- ✅ Índices criados para performance
- ⚠️ Logging não é abrangente (não cobre todos os eventos críticos)

**Localização:** `src/stores/useCRMStore.tsx:1355-1394`

---

## 3. EVENTOS CRÍTICOS - ANÁLISE DE COBERTURA

### 3.1 Autenticação e Autorização

#### 3.1.1 Login (Sign In)

**Status:** ❌ **NÃO LOGADO**

**Localização:** `src/pages/Login.tsx:38`, `src/components/AuthProvider.tsx:69-74`

**Análise:**
```typescript
// src/pages/Login.tsx:38
const { error } = await signIn(email, password)
if (error) {
  toast.error('Erro ao entrar: ' + error.message)
} else {
  toast.success('Bem-vindo de volta!')
  navigate('/')
}
// ❌ Não há logging de tentativas de login (sucesso ou falha)
```

**Problemas:**
- ❌ Tentativas de login bem-sucedidas não são logadas
- ❌ Tentativas de login falhadas não são logadas
- ❌ Não há tracking de IP, user-agent ou timestamp
- ❌ Não há detecção de padrões suspeitos (múltiplas falhas, diferentes IPs)

**Riscos:**
- Não é possível identificar ataques de força bruta
- Não é possível detectar acesso não autorizado
- Não há auditoria de acesso ao sistema
- Não há evidência em caso de investigação de segurança

**Recomendação:**
Criar tabela de `auth_logs` e implementar logging:

```typescript
// Criar migration
CREATE TABLE IF NOT EXISTS public.auth_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    event_type TEXT NOT NULL, -- 'sign_in_success', 'sign_in_failed', 'sign_out'
    ip_address TEXT,
    user_agent TEXT,
    success BOOLEAN NOT NULL,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_auth_logs_email ON public.auth_logs(email);
CREATE INDEX IF NOT EXISTS idx_auth_logs_created_at ON public.auth_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_logs_event_type ON public.auth_logs(event_type);

-- RLS - apenas admins ou o próprio usuário pode ver seus logs
ALTER TABLE public.auth_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own auth logs" ON public.auth_logs
    FOR SELECT USING (auth.uid() = user_id OR auth.jwt()->>'role' = 'admin');

-- Sistema não pode fazer SELECT (apenas INSERT)
CREATE POLICY "System can insert auth logs" ON public.auth_logs
    FOR INSERT WITH CHECK (true);
```

Implementar no código:

```typescript
// src/lib/logger.ts
export async function logAuthEvent(
  eventType: 'sign_in_success' | 'sign_in_failed' | 'sign_out',
  email: string,
  userId: string | null,
  success: boolean,
  errorMessage?: string
) {
  try {
    // Obter IP e User-Agent (via Edge Function ou client-side)
    const ipAddress = await getClientIP()
    const userAgent = navigator.userAgent

    await supabase.from('auth_logs').insert([{
      user_id: userId,
      email,
      event_type: eventType,
      ip_address: ipAddress,
      user_agent: userAgent,
      success,
      error_message: errorMessage || null,
    }])
  } catch (error) {
    // Não quebrar o fluxo se logging falhar
    console.error('Failed to log auth event:', error)
  }
}

// src/pages/Login.tsx
const handleAuth = async (e: React.FormEvent) => {
  e.preventDefault()
  setLoading(true)

  if (!isSignUp) {
    const { error, data } = await signIn(email, password)
    
    if (error) {
      // Log failed attempt
      await logAuthEvent('sign_in_failed', email, null, false, error.message)
      toast.error('Erro ao entrar: ' + error.message)
    } else {
      // Log successful login
      await logAuthEvent('sign_in_success', email, data.user?.id || null, true)
      toast.success('Bem-vindo de volta!')
      navigate('/')
    }
  }
  
  setLoading(false)
}
```

#### 3.1.2 Sign Up (Registro)

**Status:** ❌ **NÃO LOGADO**

**Localização:** `src/pages/Login.tsx:31`, `src/components/AuthProvider.tsx:56-66`

**Problemas:**
- ❌ Novos registros não são logados
- ❌ Não há tracking de origem de novos usuários

#### 3.1.3 Sign Out (Logout)

**Status:** ❌ **NÃO LOGADO**

**Localização:** `src/components/AuthProvider.tsx:77-79`

**Problemas:**
- ❌ Logouts não são logados
- ❌ Não há registro de término de sessão

### 3.2 Operações CRUD (Create, Read, Update, Delete)

#### 3.2.1 Clientes (Clients)

**Status:** ✅ **PARCIALMENTE LOGADO**

**Operações com Logging:**
- ✅ CREATE: `client_created` - `src/stores/useCRMStore.tsx:341-347`
- ✅ UPDATE: `client_updated` - `src/stores/useCRMStore.tsx:382-389`
- ✅ DELETE: `client_deleted` - `src/stores/useCRMStore.tsx:403-410`

**Análise:**
```typescript
// ✅ CREATE está logado
await logActivity(
  'client_created',
  'client',
  newClient.id,
  `Cliente "${newClient.name}" foi criado`,
  { name: newClient.name, type: newClient.type, status: newClient.status }
)
```

**Problemas:**
- ⚠️ Metadata pode conter dados sensíveis (ex: `billing_cpf_cnpj`, `billing_email`)
- ⚠️ Não há logging de leitura (SELECT)
- ⚠️ Não há logging de operações em massa

#### 3.2.2 Projetos (Jobs)

**Status:** ✅ **PARCIALMENTE LOGADO**

**Operações com Logging:**
- ✅ CREATE: `job_created` - `src/stores/useCRMStore.tsx:504-515`
- ❌ UPDATE: Não logado
- ❌ DELETE: Não logado

**Problemas:**
- ❌ Updates não são logados
- ❌ Deletes não são logados
- ⚠️ Metadata inclui valores financeiros (pode ser sensível)

#### 3.2.3 Tarefas (Tasks)

**Status:** ✅ **PARCIALMENTE LOGADO**

**Operações com Logging:**
- ✅ CREATE: `task_created` - `src/stores/useCRMStore.tsx:791-801`
- ❌ UPDATE: Não logado
- ❌ DELETE: Não logado

#### 3.2.4 Despesas (Expenses)

**Status:** ✅ **PARCIALMENTE LOGADO**

**Operações com Logging:**
- ✅ CREATE: `expense_created` - `src/stores/useCRMStore.tsx:880-891`
- ❌ UPDATE: Não logado
- ❌ DELETE: Não logado

#### 3.2.5 Pagamentos (Payments)

**Status:** ❌ **NÃO LOGADO**

**Operações:**
- ❌ CREATE: Não logado
- ❌ UPDATE: Não logado
- ❌ DELETE: Não logado (apenas console.log)

**Localização:** `src/stores/useCRMStore.tsx:1169-1337`

**Problema Crítico:**
```typescript
// src/stores/useCRMStore.tsx:1169-1337
const deletePayment = async (id: string) => {
  console.log('Iniciando exclusão de pagamento:', id)
  // ... código de exclusão ...
  // ❌ Não há logActivity() chamado
}
```

Pagamentos são dados financeiros críticos e devem ser completamente auditados.

### 3.3 Operações Sensíveis

#### 3.3.1 Sincronização com Asaas

**Status:** ⚠️ **LOGGING PARCIAL (APENAS CONSOLE)**

**Localização:** `src/stores/useCRMStore.tsx:414-464`

**Problemas:**
- ⚠️ Apenas `console.log` (não estruturado)
- ❌ Não há log na tabela `activities`
- ⚠️ Logs podem conter dados sensíveis (IDs do Asaas)

#### 3.3.2 Compartilhamento Público

**Status:** ❌ **NÃO LOGADO**

**Localização:** `src/stores/useCRMStore.tsx:1743-1784`

**Problemas:**
- ❌ Criação/remoção de links públicos não são logadas
- ❌ Acesso a links públicos não são logados
- ⚠️ Importante para segurança (detectar acesso não autorizado)

**Recomendação:**
```typescript
// Logar criação/remoção de compartilhamento
await logActivity(
  'job_public_share_enabled',
  'job',
  jobId,
  `Compartilhamento público habilitado para projeto`,
  { jobId, hasPassword: !!password }
)

// Logar acesso público (em Edge Function ou página pública)
await logActivity(
  'job_public_view',
  'job',
  jobId,
  `Projeto visualizado publicamente`,
  { token: publicShareToken, ipAddress, userAgent }
)
```

#### 3.3.3 Upload de Arquivos

**Status:** ❌ **NÃO LOGADO**

**Localização:** `src/stores/useCRMStore.tsx:1595-1625`

**Problemas:**
- ❌ Uploads de arquivos não são logados
- ❌ Deletes de arquivos não são logados
- ⚠️ Importante para auditoria e detecção de conteúdo malicioso

#### 3.3.4 Alteração de Senha

**Status:** ❌ **NÃO LOGADO**

**Localização:** `src/components/SecurityForm.tsx`

**Problemas:**
- ❌ Alterações de senha não são logadas
- ⚠️ Importante para segurança (detectar acesso não autorizado)

---

## 4. VULNERABILIDADES DE SEGURANÇA - DADOS SENSÍVEIS EM LOGS

### 4.1 ❌ CRÍTICO: Authorization Header em Logs

**Localização:** `supabase/functions/asaas-test/index.ts:265`

**Problema:**
```typescript
// supabase/functions/asaas-test/index.ts:259-265
const authHeader = req.headers.get('Authorization')
if (!authHeader) {
  console.error('Missing Authorization header')
  throw new Error('Missing Authorization header')
}

console.log('Authorization header presente:', authHeader ? 'Sim' : 'Não')
// ⚠️ Mas em outros lugares pode estar logando o valor completo
```

**Risco:**
- 🔴 JWT tokens completos podem ser logados
- 🔴 Tokens podem ser expostos em logs do servidor
- 🔴 Logs podem ser acessados por administradores ou em caso de vazamento

**Recomendação:**
```typescript
// ✅ NUNCA logar o token completo
const authHeader = req.headers.get('Authorization')
if (authHeader) {
  // Apenas logar se está presente, não o valor
  console.log('Authorization header presente: Sim')
  // OU logar apenas uma hash/prefixo
  const tokenPrefix = authHeader.substring(0, 10) + '...'
  console.log('Authorization header prefix:', tokenPrefix)
} else {
  console.log('Authorization header presente: Não')
}
```

### 4.2 ❌ CRÍTICO: Request Body Completo em Logs

**Localização:** `supabase/functions/asaas-test/index.ts:289`

**Problema:**
```typescript
// supabase/functions/asaas-test/index.ts:288-289
requestBody = await req.json()
console.log('Request body recebido:', JSON.stringify(requestBody, null, 2))
```

**Riscos:**
- 🔴 Request body pode conter dados sensíveis (CPF, CNPJ, valores, etc.)
- 🔴 Logs podem vazar informações pessoais (LGPD/GDPR)
- 🔴 Logs podem ser acessados indevidamente

**Recomendação:**
```typescript
// src/lib/logger.ts
function sanitizeForLogging(obj: any): any {
  const sensitiveKeys = [
    'password',
    'token',
    'secret',
    'api_key',
    'authorization',
    'cpf',
    'cnpj',
    'email',
    'phone',
    'credit_card',
    'billing_cpf_cnpj',
    'billing_email',
    'billing_mobile_phone',
  ]

  if (typeof obj !== 'object' || obj === null) {
    return obj
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeForLogging)
  }

  const sanitized: any = {}
  for (const [key, value] of Object.entries(obj)) {
    const lowerKey = key.toLowerCase()
    const isSensitive = sensitiveKeys.some(sk => lowerKey.includes(sk))
    
    if (isSensitive) {
      sanitized[key] = '[REDACTED]'
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeForLogging(value)
    } else {
      sanitized[key] = value
    }
  }
  
  return sanitized
}

// Uso:
const sanitizedBody = sanitizeForLogging(requestBody)
console.log('Request body recebido:', JSON.stringify(sanitizedBody, null, 2))
```

### 4.3 ❌ CRÍTICO: Payment Body em Logs

**Localização:** `supabase/functions/asaas-test/index.ts:111`

**Problema:**
```typescript
// supabase/functions/asaas-test/index.ts:111
console.log('Criando pagamento no Asaas:', JSON.stringify(paymentBody, null, 2))
```

**Riscos:**
- 🔴 Payment body pode conter dados sensíveis (valores, descrições, IDs)
- 🔴 Logs podem vazar informações financeiras
- 🔴 Violação de privacidade (LGPD/GDPR)

**Recomendação:**
```typescript
const sanitizedPaymentBody = sanitizeForLogging(paymentBody)
console.log('Criando pagamento no Asaas:', JSON.stringify(sanitizedPaymentBody, null, 2))
```

### 4.4 ⚠️ MÉDIO: Webhook Events em Logs

**Localização:** `supabase/functions/asaas-webhook/index.ts:83`

**Problema:**
```typescript
// supabase/functions/asaas-webhook/index.ts:83
console.log('Webhook recebido:', JSON.stringify(event, null, 2))
```

**Riscos:**
- ⚠️ Webhook events podem conter dados pessoais (nome, email, CPF)
- ⚠️ Logs podem vazar informações de clientes

**Recomendação:**
```typescript
const sanitizedEvent = sanitizeForLogging(event)
console.log('Webhook recebido:', JSON.stringify(sanitizedEvent, null, 2))
```

### 4.5 ⚠️ MÉDIO: Metadata em Activities

**Localização:** `src/stores/useCRMStore.tsx:1355-1394`

**Problema:**
```typescript
// src/stores/useCRMStore.tsx:388
await logActivity(
  'client_updated',
  'client',
  id,
  `Cliente "${updatedClient.name}" foi atualizado`,
  { name: updatedClient.name, changes: Object.keys(updateData) }
  // ⚠️ Se updateData contiver dados sensíveis, podem ser logados em outros lugares
)
```

**Análise:**
- ✅ Atualmente parece seguro (apenas `Object.keys`)
- ⚠️ Mas em outros lugares, objetos completos podem ser passados para metadata
- ⚠️ Metadata pode conter dados sensíveis se não sanitizado

**Recomendação:**
```typescript
// src/stores/useCRMStore.tsx
const logActivity = async (
  type: ActivityType,
  entityType: ActivityEntityType,
  entityId: string,
  description: string,
  metadata?: Record<string, any>
) => {
  // Sanitizar metadata antes de logar
  const sanitizedMetadata = metadata ? sanitizeForLogging(metadata) : null
  
  await supabase.from('activities').insert([{
    // ...
    metadata: sanitizedMetadata,
  }])
}
```

---

## 5. ARQUITETURA DE LOGGING ATUAL

### 5.1 Frontend (React)

**Status:** ⚠️ **CONSOLE.LOG APENAS**

**Problemas:**
- ⚠️ Apenas `console.log`, `console.error`, `console.warn`
- ❌ Logs não são coletados/centralizados
- ❌ Logs não são enviados para servidor
- ❌ Logs são perdidos quando página recarrega
- ❌ Não há níveis de log estruturados

**Localização:** Múltiplos arquivos (`src/stores/useCRMStore.tsx`, `src/pages/*.tsx`)

### 5.2 Backend (Edge Functions)

**Status:** ⚠️ **CONSOLE.LOG (SUPABASE LOGS)**

**Problemas:**
- ⚠️ Apenas `console.log`
- ✅ Logs são coletados pelo Supabase (pode ser acessado via dashboard)
- ⚠️ Mas não há estrutura/níveis de log
- ⚠️ Logs podem conter dados sensíveis

**Localização:** `supabase/functions/*/index.ts`

### 5.3 Banco de Dados (Activities Table)

**Status:** ✅ **ESTRUTURADO, MAS INCOMPLETO**

**Pontos Positivos:**
- ✅ Estrutura adequada
- ✅ RLS habilitado
- ✅ Imutável

**Pontos Negativos:**
- ⚠️ Não é abrangente
- ⚠️ Metadata não é sanitizado
- ⚠️ Não há retenção/expiração configurada

---

## 6. RECOMENDAÇÕES DE IMPLEMENTAÇÃO

### 6.1 Prioridade Alta (Implementar Imediatamente)

#### 6.1.1 Implementar Sanitização de Dados Sensíveis

**Criar utilitário de sanitização:**

```typescript
// src/lib/logger.ts
const SENSITIVE_KEYS = [
  'password',
  'token',
  'secret',
  'api_key',
  'authorization',
  'auth',
  'jwt',
  'access_token',
  'refresh_token',
  'cpf',
  'cnpj',
  'billing_cpf_cnpj',
  'billing_email',
  'billing_mobile_phone',
  'email', // Opcional - pode ser sensível em alguns contextos
  'phone',
  'mobile_phone',
  'credit_card',
  'card_number',
  'cvv',
]

export function sanitizeForLogging(obj: any, depth = 0): any {
  // Prevenir recursão infinita
  if (depth > 10) {
    return '[MAX_DEPTH]'
  }

  if (obj === null || obj === undefined) {
    return obj
  }

  // Strings - verificar se contém dados sensíveis
  if (typeof obj === 'string') {
    // Verificar se parece ser um token (longo, alfanumérico)
    if (obj.length > 20 && /^[A-Za-z0-9_-]+$/.test(obj)) {
      return '[TOKEN]'
    }
    // Verificar se parece ser um email (mas não logar)
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(obj)) {
      return '[EMAIL]'
    }
    return obj
  }

  // Números e booleanos - OK para logar
  if (typeof obj !== 'object') {
    return obj
  }

  // Arrays
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeForLogging(item, depth + 1))
  }

  // Objetos
  const sanitized: any = {}
  for (const [key, value] of Object.entries(obj)) {
    const lowerKey = key.toLowerCase()
    const isSensitive = SENSITIVE_KEYS.some(sk => lowerKey.includes(sk))
    
    if (isSensitive) {
      sanitized[key] = '[REDACTED]'
    } else {
      sanitized[key] = sanitizeForLogging(value, depth + 1)
    }
  }
  
  return sanitized
}
```

**Usar em todos os logs:**

```typescript
// Edge Functions
const sanitizedBody = sanitizeForLogging(requestBody)
console.log('Request body:', JSON.stringify(sanitizedBody, null, 2))

// Activities
const sanitizedMetadata = sanitizeForLogging(metadata)
await logActivity(type, entityType, entityId, description, sanitizedMetadata)
```

#### 6.1.2 Implementar Logging de Autenticação

**Criar migration para `auth_logs`:**

```sql
-- supabase/migrations/XXXXXX_create_auth_logs.sql
CREATE TABLE IF NOT EXISTS public.auth_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    event_type TEXT NOT NULL CHECK (event_type IN ('sign_in_success', 'sign_in_failed', 'sign_out', 'sign_up')),
    ip_address TEXT,
    user_agent TEXT,
    success BOOLEAN NOT NULL,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_logs_email ON public.auth_logs(email);
CREATE INDEX IF NOT EXISTS idx_auth_logs_user_id ON public.auth_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_logs_created_at ON public.auth_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_logs_event_type ON public.auth_logs(event_type);

ALTER TABLE public.auth_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own auth logs" ON public.auth_logs
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert auth logs" ON public.auth_logs
    FOR INSERT WITH CHECK (true);
```

**Implementar logging:**

```typescript
// src/lib/auth-logger.ts
export async function logAuthEvent(
  eventType: 'sign_in_success' | 'sign_in_failed' | 'sign_out' | 'sign_up',
  email: string,
  userId: string | null,
  success: boolean,
  errorMessage?: string
) {
  try {
    // Obter IP (via Edge Function ou client-side)
    // Para client-side, pode usar serviço externo ou Edge Function
    const ipAddress = await getClientIP() // Implementar helper
    const userAgent = navigator.userAgent

    await supabase.from('auth_logs').insert([{
      user_id: userId,
      email: email.toLowerCase().trim(), // Normalizar
      event_type: eventType,
      ip_address: ipAddress,
      user_agent: userAgent,
      success,
      error_message: errorMessage || null,
    }])
  } catch (error) {
    // Não quebrar o fluxo se logging falhar
    console.error('Failed to log auth event:', error)
  }
}
```

#### 6.1.3 Completar Logging de Operações CRUD

**Adicionar logging faltante:**

```typescript
// Jobs - UPDATE e DELETE
const updateJob = async (id: string, updateData: Partial<Job>) => {
  // ... código de update ...
  
  await logActivity(
    'job_updated',
    'job',
    id,
    `Projeto "${updatedJob.title}" foi atualizado`,
    { title: updatedJob.title, changes: Object.keys(updateData) }
  )
}

const deleteJob = async (id: string) => {
  const job = jobs.find((j) => j.id === id)
  // ... código de delete ...
  
  if (job) {
    await logActivity(
      'job_deleted',
      'job',
      id,
      `Projeto "${job.title}" foi excluído`,
      { title: job.title }
    )
  }
}

// Tasks - UPDATE e DELETE
// Expenses - UPDATE e DELETE
// Payments - CREATE, UPDATE, DELETE
```

### 6.2 Prioridade Média

#### 6.2.1 Implementar Sistema de Logging Estruturado

**Criar logger estruturado:**

```typescript
// src/lib/logger.ts
type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  level: LogLevel
  message: string
  context?: Record<string, any>
  timestamp: string
  userId?: string
  userAgent?: string
  url?: string
}

class Logger {
  private log(level: LogLevel, message: string, context?: Record<string, any>) {
    const entry: LogEntry = {
      level,
      message,
      context: context ? sanitizeForLogging(context) : undefined,
      timestamp: new Date().toISOString(),
      userId: this.getUserId(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    }

    // Console output (desenvolvimento)
    if (import.meta.env.DEV) {
      const consoleMethod = level === 'error' ? 'error' : 
                           level === 'warn' ? 'warn' : 'log'
      console[consoleMethod](`[${level.toUpperCase()}]`, message, entry)
    }

    // Enviar para servidor (produção)
    if (import.meta.env.PROD) {
      this.sendToServer(entry).catch(err => {
        console.error('Failed to send log to server:', err)
      })
    }
  }

  private async sendToServer(entry: LogEntry) {
    // Enviar para Edge Function que salva no banco
    await supabase.functions.invoke('log-event', {
      body: entry,
    })
  }

  private getUserId(): string | undefined {
    // Obter do AuthProvider
    const { user } = useAuth()
    return user?.id
  }

  debug(message: string, context?: Record<string, any>) {
    this.log('debug', message, context)
  }

  info(message: string, context?: Record<string, any>) {
    this.log('info', message, context)
  }

  warn(message: string, context?: Record<string, any>) {
    this.log('warn', message, context)
  }

  error(message: string, context?: Record<string, any>) {
    this.log('error', message, context)
  }
}

export const logger = new Logger()
```

**Usar no código:**

```typescript
// Ao invés de:
console.log('Erro ao criar cliente:', error)

// Usar:
logger.error('Erro ao criar cliente', { error: error.message, clientId })
```

#### 6.2.2 Implementar Retenção de Logs

**Criar função de limpeza:**

```sql
-- Supabase Edge Function ou Database Function
CREATE OR REPLACE FUNCTION cleanup_old_logs()
RETURNS void AS $$
BEGIN
  -- Deletar auth_logs mais antigos que 90 dias
  DELETE FROM public.auth_logs
  WHERE created_at < NOW() - INTERVAL '90 days';
  
  -- Deletar activities mais antigos que 1 ano (ou arquivar)
  DELETE FROM public.activities
  WHERE created_at < NOW() - INTERVAL '1 year';
END;
$$ LANGUAGE plpgsql;

-- Executar via cron job ou manualmente
```

#### 6.2.3 Implementar Logging de Acesso Público

**Logar acessos a projetos públicos:**

```typescript
// src/pages/PublicJobView.tsx
useEffect(() => {
  if (job && authenticated) {
    // Logar acesso público
    logPublicAccess(job.id, token)
  }
}, [job, authenticated, token])

// src/lib/public-logger.ts
export async function logPublicAccess(jobId: string, token: string) {
  try {
    const ipAddress = await getClientIP()
    const userAgent = navigator.userAgent

    await supabase.from('public_access_logs').insert([{
      job_id: jobId,
      token_prefix: token.substring(0, 8) + '...', // Não logar token completo
      ip_address: ipAddress,
      user_agent: userAgent,
      accessed_at: new Date().toISOString(),
    }])
  } catch (error) {
    console.error('Failed to log public access:', error)
  }
}
```

### 6.3 Prioridade Baixa (Melhorias Futuras)

#### 6.3.1 Centralizar Logs em Serviço Externo

- Integrar com serviços como Sentry, LogRocket, ou DataDog
- Permite análise avançada, alertas e visualização

#### 6.3.2 Implementar Alertas de Segurança

- Alertar sobre múltiplas tentativas de login falhadas
- Alertar sobre acesso de IPs suspeitos
- Alertar sobre operações sensíveis (delete, compartilhamento público)

---

## 7. CHECKLIST DE IMPLEMENTAÇÃO

### 7.1 Segurança de Dados
- [ ] Implementar sanitização de dados sensíveis ⚠️ **CRÍTICO**
- [ ] Remover logs de Authorization headers completos ⚠️ **CRÍTICO**
- [ ] Sanitizar request bodies antes de logar ⚠️ **CRÍTICO**
- [ ] Sanitizar metadata em activities ⚠️ **MÉDIO**
- [ ] Validar que senhas nunca são logadas ✅ (já não são logadas)

### 7.2 Cobertura de Eventos
- [ ] Logging de login (sucesso/falha) ⚠️ **CRÍTICO**
- [ ] Logging de logout ⚠️ **MÉDIO**
- [ ] Logging de sign up ⚠️ **MÉDIO**
- [ ] Logging de UPDATE para Jobs ⚠️ **MÉDIO**
- [ ] Logging de DELETE para Jobs ⚠️ **MÉDIO**
- [ ] Logging de UPDATE para Tasks ⚠️ **MÉDIO**
- [ ] Logging de DELETE para Tasks ⚠️ **MÉDIO**
- [ ] Logging de UPDATE para Expenses ⚠️ **MÉDIO**
- [ ] Logging de DELETE para Expenses ⚠️ **MÉDIO**
- [ ] Logging de CREATE/UPDATE/DELETE para Payments ⚠️ **CRÍTICO**
- [ ] Logging de compartilhamento público ⚠️ **MÉDIO**
- [ ] Logging de upload de arquivos ⚠️ **BAIXO**
- [ ] Logging de alteração de senha ⚠️ **MÉDIO**

### 7.3 Infraestrutura
- [ ] Sistema de logging estruturado ⚠️ **MÉDIO**
- [ ] Retenção/expiração de logs ⚠️ **MÉDIO**
- [ ] Logging de acesso público ⚠️ **MÉDIO**
- [ ] Centralização de logs (futuro) ⚠️ **BAIXO**
- [ ] Alertas de segurança (futuro) ⚠️ **BAIXO**

---

## 8. RESUMO EXECUTIVO

### 8.1 Status Atual

**Avaliação:** 🟡 **INCOMPLETO E COM VULNERABILIDADES**

**Pontos Positivos:**
- ✅ Sistema de atividades (activities table) implementado
- ✅ Algumas operações CRUD são logadas
- ✅ Estrutura básica existe

**Pontos Negativos:**
- ❌ **CRÍTICO:** Dados sensíveis sendo logados (tokens, request bodies)
- ❌ **CRÍTICO:** Tentativas de login não são logadas
- ❌ Operações críticas não são logadas (payments, updates, deletes)
- ⚠️ Logging não é estruturado (apenas console.log)
- ⚠️ Logs não são sanitizados

### 8.2 Riscos Identificados

**Alto Risco:**
1. 🔴 Tokens JWT podem ser expostos em logs
2. 🔴 Dados pessoais (CPF, email, telefone) podem ser logados
3. 🔴 Não é possível detectar ataques de força bruta
4. 🔴 Não há auditoria de acesso ao sistema

**Médio Risco:**
1. ⚠️ Operações financeiras (payments) não são completamente auditadas
2. ⚠️ Não há registro de acessos a dados públicos
3. ⚠️ Metadata pode conter dados sensíveis

### 8.3 Prioridades de Implementação

**Imediato (Semana 1):**
1. Implementar sanitização de dados sensíveis
2. Remover logs de tokens completos
3. Implementar logging de autenticação

**Curto Prazo (Semana 2-4):**
1. Completar logging de operações CRUD
2. Implementar sistema de logging estruturado
3. Sanitizar metadata em activities

**Médio Prazo (Mês 2-3):**
1. Implementar retenção de logs
2. Logging de acesso público
3. Alertas de segurança

---

## 9. REFERÊNCIAS

- OWASP Logging Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
- GDPR Compliance - Logging: https://gdpr.eu/data-protection-by-design-and-by-default/
- LGPD - Logs e Auditoria: https://www.lgpdbrasil.com.br/
- Supabase Logs: https://supabase.com/docs/guides/platform/logs

