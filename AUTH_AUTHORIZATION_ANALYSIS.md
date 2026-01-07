# Análise de Autenticação e Autorização - Relatório de Segurança

## Resumo Executivo

Este documento apresenta uma análise completa do sistema de autenticação e autorização do projeto, identificando pontos fortes, vulnerabilidades e sugerindo melhorias para implementar o princípio de menor privilégio.

---

## 1. ARQUITETURA DE AUTENTICAÇÃO

### 1.1 Sistema Atual

O projeto utiliza **Supabase Auth** para autenticação, que fornece:
- ✅ Autenticação baseada em email/senha
- ✅ Gerenciamento de sessões JWT
- ✅ Integração com Row Level Security (RLS)

### 1.2 Fluxo de Autenticação

```
1. Usuário faz login → Supabase Auth valida credenciais
2. Supabase retorna JWT token → Armazenado no localStorage
3. Token é incluído automaticamente em todas as requisições ao Supabase
4. RLS policies no banco validam acesso baseado em auth.uid()
```

**Localização:** `src/components/AuthProvider.tsx`

---

## 2. PROTEÇÃO DE ROTAS (Frontend)

### 2.1 Proteção no Nível de Layout

**Status:** ✅ **PROTEGIDO CORRETAMENTE**

O componente `Layout` funciona como guard de rota:

```typescript
// src/components/Layout.tsx:56-58
if (!user) {
  return <Navigate to="/login" replace />
}
```

**Análise:**
- ✅ Todas as rotas dentro de `<Route element={<Layout />}>` exigem autenticação
- ✅ Redirecionamento automático para `/login` se não autenticado
- ✅ Loading state durante verificação de sessão

**Rotas Protegidas:**
- `/` (Index)
- `/dashboard` (Analysis)
- `/clientes` (Clients)
- `/clientes/:id` (ClientDetail)
- `/trabalhos` (Jobs)
- `/trabalhos/:id` (JobDetail)
- `/tarefas` (Tasks)
- `/despesas` (Expenses)
- `/atividades` (Activities)
- `/settings` (Settings)

**Rotas Públicas:**
- `/login` - Acesso público
- `/public/project/:token` - Acesso público (compartilhamento controlado)

---

## 3. ROW LEVEL SECURITY (RLS) - Backend

### 3.1 Status das Policies

**Status:** ✅ **RLS HABILITADO EM TODAS AS TABELAS**

Todas as tabelas principais possuem RLS habilitado com policies adequadas:

#### 3.1.1 Tabela: `clients`
```sql
-- Select, Insert, Update, Delete: auth.uid() = user_id
```
✅ **SEGURO**

#### 3.1.2 Tabela: `jobs`
```sql
-- Select, Insert, Update, Delete: auth.uid() = user_id
-- Select adicional: public_share_enabled = true (para compartilhamento público)
```
✅ **SEGURO**

#### 3.1.3 Tabela: `payments`
```sql
-- Select, Insert, Update, Delete: auth.uid() = user_id
```
✅ **SEGURO**

#### 3.1.4 Tabela: `tasks`
```sql
-- Select, Insert, Update, Delete: auth.uid() = user_id
```
✅ **SEGURO**

#### 3.1.5 Tabela: `expenses`
```sql
-- Select, Insert, Update, Delete: auth.uid() = user_id
```
✅ **SEGURO**

#### 3.1.6 Tabela: `job_files`
```sql
-- Select, Insert, Delete: auth.uid() = user_id
```
✅ **SEGURO**

#### 3.1.7 Tabela: `job_comments`
```sql
-- Select, Insert, Update, Delete: auth.uid() = user_id
-- Select adicional: Public access para jobs compartilhados
```
✅ **SEGURO**

#### 3.1.8 Tabela: `expense_categories`
```sql
-- Select, Insert, Update, Delete: auth.uid() = user_id
```
✅ **SEGURO**

#### 3.1.9 Tabela: `activities`
```sql
-- Select, Insert: auth.uid() = user_id
-- Select adicional: Public access para jobs compartilhados
```
✅ **SEGURO**

#### 3.1.10 Tabela: `notifications`
```sql
-- Select, Insert, Update, Delete: auth.uid() = user_id
```
✅ **SEGURO**

**Localização:** `supabase/migrations/*.sql`

---

## 4. VULNERABILIDADES E PROBLEMAS IDENTIFICADOS

### 4.1 ❌ CRÍTICO: Falta de Verificação Explícita de Ownership

**Problema:**
As operações UPDATE e DELETE no código frontend **não verificam explicitamente** se o recurso pertence ao usuário antes de executar. Elas confiam **apenas** no RLS do Supabase.

**Exemplos Problemáticos:**

#### 4.1.1 Update Client
```typescript
// src/stores/useCRMStore.tsx:354-391
const updateClient = async (id: string, updateData: Partial<Client>) => {
  const { data, error } = await supabase
    .from('clients')
    .update({...})
    .eq('id', id)  // ❌ Não verifica user_id
    .select()
}
```

#### 4.1.2 Delete Client
```typescript
// src/stores/useCRMStore.tsx:393-412
const deleteClient = async (id: string) => {
  const { error } = await supabase
    .from('clients')
    .delete()
    .eq('id', id)  // ❌ Não verifica user_id
}
```

#### 4.1.3 Update Job
```typescript
// src/stores/useCRMStore.tsx:745-759
const updateJob = async (id: string, updateData: Partial<Job>) => {
  const { data, error } = await supabase
    .from('jobs')
    .update(dbData)
    .eq('id', id)  // ❌ Não verifica user_id
    .select()
}
```

#### 4.1.4 Delete Job
```typescript
// src/stores/useCRMStore.tsx:761-765
const deleteJob = async (id: string) => {
  const { error } = await supabase
    .from('jobs')
    .delete()
    .eq('id', id)  // ❌ Não verifica user_id
}
```

**Riscos:**
- ⚠️ Se RLS falhar ou for desabilitado acidentalmente, todas as operações ficam vulneráveis
- ⚠️ Não há feedback claro quando uma operação falha por falta de permissão
- ⚠️ Dificulta debugging e auditoria

**Recomendação:**
Implementar verificação explícita de ownership **antes** de executar operações:

```typescript
const updateClient = async (id: string, updateData: Partial<Client>) => {
  if (!user?.id) throw new Error('User not authenticated')
  
  // Verificar ownership primeiro
  const { data: existingClient, error: fetchError } = await supabase
    .from('clients')
    .select('id, user_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()
  
  if (fetchError || !existingClient) {
    throw new Error('Cliente não encontrado ou você não tem permissão')
  }
  
  // Agora fazer o update
  const { data, error } = await supabase
    .from('clients')
    .update({...})
    .eq('id', id)
    .eq('user_id', user.id)  // ✅ Verificação adicional
    .select()
}
```

### 4.2 ⚠️ MÉDIO: Queries SELECT Não Filtram por user_id

**Problema:**
As queries SELECT confiam apenas no RLS, sem filtros explícitos:

```typescript
// src/stores/useCRMStore.tsx:174-183
const fetchClients = async () => {
  const { data, error } = await supabase
    .from('clients')
    .select('*')  // ❌ Não filtra por user_id explicitamente
}
```

**Análise:**
- ✅ RLS garante que apenas dados do usuário são retornados
- ⚠️ Mas não há verificação explícita no código
- ⚠️ Se RLS falhar, dados de outros usuários podem ser expostos

**Recomendação (Opcional, mas recomendado):**
Adicionar filtros explícitos para clareza e segurança em camadas:

```typescript
const fetchClients = async () => {
  if (!user?.id) throw new Error('User not authenticated')
  
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('user_id', user.id)  // ✅ Filtro explícito
}
```

### 4.3 ⚠️ MÉDIO: PublicJobView - Acesso Público

**Status:** ⚠️ **FUNCIONAL, MAS PRECISA REVISÃO**

O `PublicJobView` permite acesso a jobs sem autenticação através de token:

```typescript
// src/pages/PublicJobView.tsx:39-99
const loadPublicJob = async () => {
  const { data: jobData, error: jobError } = await supabase
    .from('jobs')
    .select('*')
    .eq('public_share_token', token)
    .eq('public_share_enabled', true)
    .single()
}
```

**Análise:**
- ✅ RLS policy existe para acesso público (`public_share_enabled = true`)
- ✅ Proteção por senha opcional implementada
- ⚠️ Token não é validado (pode ser qualquer string)
- ⚠️ Não há rate limiting ou proteção contra brute force

**Recomendações:**
1. Validar formato do token (deve ser UUID):
```typescript
import { z } from 'zod'

const tokenSchema = z.string().uuid('Token inválido')

export default function PublicJobView() {
  const { token: rawToken } = useParams<{ token: string }>()
  
  const tokenResult = tokenSchema.safeParse(rawToken)
  if (!tokenResult.success || !rawToken) {
    return <ErrorComponent message="Token inválido" />
  }
  
  const token = tokenResult.data
  // ...
}
```

2. Implementar rate limiting no backend
3. Adicionar logging de acessos públicos

### 4.4 ✅ BOM: Verificações de Ownership em Operações Específicas

**Pontos Positivos:**

Algumas operações **já verificam** ownership explicitamente:

#### 4.4.1 Job Files
```typescript
// src/stores/useCRMStore.tsx:1627-1660
const deleteJobFile = async (fileId: string) => {
  // ✅ Verifica autenticação
  if (!user?.id) throw new Error('User not authenticated')

  // ✅ Verifica ownership antes de deletar
  const { data: fileData, error: fetchError } = await supabase
    .from('job_files')
    .select('file_path')
    .eq('id', fileId)
    .eq('user_id', user.id)  // ✅ Filtro explícito
    .single()

  // ...
}
```

#### 4.4.2 Job Comments
```typescript
// src/stores/useCRMStore.tsx:1700-1725
const updateJobComment = async (commentId: string, content: string) => {
  if (!user?.id) throw new Error('User not authenticated')

  const { error } = await supabase
    .from('job_comments')
    .update({...})
    .eq('id', commentId)
    .eq('user_id', user.id)  // ✅ Filtro explícito
}

const deleteJobComment = async (commentId: string) => {
  if (!user?.id) throw new Error('User not authenticated')

  const { error } = await supabase
    .from('job_comments')
    .delete()
    .eq('id', commentId)
    .eq('user_id', user.id)  // ✅ Filtro explícito
}
```

#### 4.4.3 Public Share Update
```typescript
// src/stores/useCRMStore.tsx:1770-1775
const { data, error } = await supabase
  .from('jobs')
  .update(dbData)
  .eq('id', jobId)
  .eq('user_id', user.id)  // ✅ Filtro explícito
  .select()
```

**Recomendação:**
Aplicar o mesmo padrão em **todas** as operações UPDATE e DELETE.

---

## 5. EDGE FUNCTIONS - Autenticação e Autorização

### 5.1 asaas-test Edge Function

**Status:** ✅ **AUTENTICAÇÃO IMPLEMENTADA**

```typescript
// supabase/functions/asaas-test/index.ts:258-284
const authHeader = req.headers.get('Authorization')
if (!authHeader) {
  throw new Error('Missing Authorization header')
}

// Cria cliente com contexto de autenticação do usuário
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_ANON_KEY') ?? '',
  { global: { headers: { Authorization: authHeader } } },
)

// Verifica usuário autenticado
const { data: { user: currentUser }, error: userError } = 
  await supabase.auth.getUser()
```

**Análise:**
- ✅ Requer header Authorization
- ✅ Valida token JWT
- ✅ Usa RLS através do cliente autenticado
- ✅ Verifica ownership em operações sensíveis (ex: `fixAndDeletePayment`)

**Exemplo de Verificação de Ownership:**
```typescript
// supabase/functions/asaas-test/index.ts:329-343
// Verifica se o cliente pertence ao usuário
const { data: client, error: clientError } = await serviceRoleClient
  .from('clients')
  .select('id, user_id')
  .eq('id', payment.client_id)
  .single()

if (client.user_id !== userId) {
  throw new Error('Você não tem permissão para deletar este pagamento')
}
```

**Recomendação:**
✅ **MANTÉM** - Implementação correta

### 5.2 asaas-webhook Edge Function

**Status:** ⚠️ **USA SERVICE ROLE (NECESSÁRIO, MAS CUIDADO)**

```typescript
// supabase/functions/asaas-webhook/index.ts:90-94
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
)
```

**Análise:**
- ✅ Webhook precisa usar service role (bypassa RLS para atualizar dados)
- ✅ Validação de token opcional implementada
- ⚠️ Service role key é muito poderosa (acesso total ao banco)

**Riscos:**
- 🔴 Se service role key for exposta, acesso total ao banco
- 🔴 Sem autenticação de usuário (webhook externo)

**Recomendações:**
1. ✅ **MANTÉM** uso de service role (necessário para webhooks)
2. ✅ **MANTÉM** validação de token webhook (`ASAAS_WEBHOOK_TOKEN`)
3. ✅ Adicionar logging de todas as operações do webhook
4. ✅ Implementar rate limiting no webhook
5. ✅ Validar origem das requisições (se possível)

---

## 6. STORAGE BUCKETS - Políticas de Acesso

### 6.1 Bucket: `avatars`

**Status:** ⚠️ **POLÍTICAS PODEM SER MELHORADAS**

```sql
-- Política atual permite upload público
CREATE POLICY "Anyone can upload an avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars')
```

**Problemas:**
- ⚠️ Permite que qualquer usuário autenticado faça upload (não apenas no próprio diretório)
- ⚠️ Política de update/delete permite acesso se `auth.uid() = owner`

**Recomendação:**
Restringir uploads para apenas o próprio diretório do usuário:

```sql
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
```

### 6.2 Bucket: `job-files`

**Status:** ✅ **PROTEGIDO ADEQUADAMENTE**

```sql
-- Políticas restritivas baseadas em owner e bucket
```

✅ **SEGURO** - Usuários só podem acessar seus próprios arquivos

---

## 7. PRINCÍPIO DE MENOR PRIVILÉGIO - ANÁLISE

### 7.1 Nível de Usuário

**Status:** ⚠️ **PARCIALMENTE IMPLEMENTADO**

**Pontos Positivos:**
- ✅ Usuários só podem acessar seus próprios dados (via RLS)
- ✅ Não há sistema de roles/permissões (simplifica segurança)

**Problemas:**
- ⚠️ Não há verificação explícita de ownership no código
- ⚠️ Confiança total no RLS (camada única de segurança)

### 7.2 Nível de Código

**Status:** ⚠️ **PRECISA MELHORIAS**

**Recomendações:**
1. Adicionar verificação explícita de ownership antes de UPDATE/DELETE
2. Adicionar filtros `.eq('user_id', user.id)` em todas as queries
3. Validar entrada (IDs, tokens) antes de processar
4. Adicionar tratamento de erro específico para "permission denied"

---

## 8. VULNERABILIDADES DE SEGURANÇA

### 8.1 ❌ CRÍTICO: IDOR (Insecure Direct Object Reference)

**Risco:** Médio-Alto

**Descrição:**
Se um usuário conseguir adivinhar ou descobrir o ID de um recurso de outro usuário, ele pode tentar acessá-lo. Embora o RLS impeça o acesso, não há feedback claro no código.

**Mitigação Atual:**
- ✅ RLS impede acesso
- ❌ Não há verificação explícita

**Recomendação:**
Implementar verificação explícita de ownership + tratamento de erro adequado:

```typescript
const getClientById = async (id: string): Promise<Client | null> => {
  if (!user?.id) return null
  
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()
  
  if (error || !data) {
    // Não logar erro específico para não vazar informação
    return null
  }
  
  return mapClientFromDB(data)
}
```

### 8.2 ⚠️ MÉDIO: Token Enumeration (PublicJobView)

**Risco:** Baixo-Médio

**Descrição:**
Tokens de compartilhamento público podem ser enumerados/forçados. UUIDs são difíceis de adivinhar, mas não impossíveis.

**Mitigação Atual:**
- ✅ Tokens são UUIDs (difíceis de adivinhar)
- ✅ Senha opcional fornece camada adicional
- ❌ Não há rate limiting

**Recomendação:**
1. Implementar rate limiting no backend
2. Adicionar logging de tentativas de acesso
3. Considerar tokens mais longos ou com expiração

### 8.3 ✅ BAIXO: Session Hijacking

**Risco:** Baixo

**Mitigação:**
- ✅ JWT tokens no localStorage (Supabase gerencia)
- ✅ Tokens têm expiração
- ✅ HTTPS deve ser usado em produção

**Recomendação:**
- ✅ Garantir HTTPS em produção
- ✅ Considerar httpOnly cookies para tokens (requer mudança no Supabase)

---

## 9. RECOMENDAÇÕES DE IMPLEMENTAÇÃO

### 9.1 Prioridade Alta (Implementar Imediatamente)

#### 9.1.1 Adicionar Verificação de Ownership Explícita

Criar função helper:

```typescript
// src/lib/auth-helpers.ts
export async function verifyOwnership(
  table: string,
  resourceId: string,
  userId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from(table)
    .select('id, user_id')
    .eq('id', resourceId)
    .eq('user_id', userId)
    .single()
  
  return !error && !!data
}
```

Usar em todas as operações UPDATE/DELETE:

```typescript
const updateClient = async (id: string, updateData: Partial<Client>) => {
  if (!user?.id) throw new Error('User not authenticated')
  
  // Verificar ownership
  const hasAccess = await verifyOwnership('clients', id, user.id)
  if (!hasAccess) {
    throw new Error('Cliente não encontrado ou sem permissão')
  }
  
  // Proceder com update
  const { data, error } = await supabase
    .from('clients')
    .update({...})
    .eq('id', id)
    .eq('user_id', user.id)  // Dupla verificação
    .select()
}
```

#### 9.1.2 Adicionar Filtros user_id em Queries SELECT

```typescript
const fetchClients = async () => {
  if (!user?.id) throw new Error('User not authenticated')
  
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('user_id', user.id)  // Filtro explícito
}
```

#### 9.1.3 Validar IDs em Parâmetros de URL

```typescript
// src/pages/ClientDetail.tsx
import { z } from 'zod'

const idSchema = z.string().uuid('ID inválido')

export default function ClientDetail() {
  const { id: rawId } = useParams<{ id: string }>()
  
  const idResult = idSchema.safeParse(rawId)
  if (!idResult.success) {
    return <NotFound />
  }
  
  const id = idResult.data
  // ...
}
```

### 9.2 Prioridade Média

#### 9.2.1 Melhorar Políticas de Storage

Restringir uploads de avatar para apenas o próprio diretório.

#### 9.2.2 Adicionar Rate Limiting

- Implementar rate limiting no PublicJobView
- Adicionar rate limiting em Edge Functions

#### 9.2.3 Logging de Auditoria

- Logar todas as operações sensíveis (UPDATE, DELETE)
- Logar acessos ao PublicJobView
- Logar tentativas de acesso negadas

### 9.3 Prioridade Baixa (Melhorias Futuras)

#### 9.3.1 Sistema de Roles (se necessário)

Se no futuro precisar de diferentes níveis de acesso:
- Admin
- Usuário regular
- Visualizador (read-only)

#### 9.3.2 Refresh Token Rotation

Implementar rotação de refresh tokens para maior segurança.

#### 9.3.3 2FA (Two-Factor Authentication)

Adicionar autenticação de dois fatores para contas sensíveis.

---

## 10. CHECKLIST DE SEGURANÇA

### 10.1 Autenticação
- [x] Login implementado
- [x] Logout implementado
- [x] Sessões gerenciadas pelo Supabase
- [ ] Rate limiting em login (recomendado)
- [ ] 2FA (opcional, futuro)

### 10.2 Autorização
- [x] RLS habilitado em todas as tabelas
- [x] Rotas protegidas no frontend
- [ ] Verificação explícita de ownership (implementar)
- [ ] Filtros user_id em queries SELECT (implementar)
- [ ] Validação de IDs em parâmetros (implementar)

### 10.3 Edge Functions
- [x] Autenticação JWT implementada
- [x] Verificação de ownership em operações sensíveis
- [x] Webhook com validação de token
- [ ] Rate limiting (recomendado)
- [ ] Logging de auditoria (recomendado)

### 10.4 Storage
- [x] Políticas RLS configuradas
- [ ] Políticas de avatar melhoradas (recomendado)
- [x] Job files protegidos adequadamente

---

## 11. CONCLUSÃO

### 11.1 Pontos Fortes

1. ✅ **RLS Implementado Corretamente**: Todas as tabelas têm RLS com policies adequadas
2. ✅ **Rotas Protegidas**: Layout componente protege todas as rotas principais
3. ✅ **Autenticação Robusta**: Supabase Auth fornece segurança de nível empresarial
4. ✅ **Edge Functions Seguras**: Verificam autenticação e ownership

### 11.2 Pontos Fracos

1. ❌ **Falta Verificação Explícita**: Operações UPDATE/DELETE não verificam ownership explicitamente
2. ⚠️ **Confiança Excessiva no RLS**: Código confia apenas em uma camada de segurança
3. ⚠️ **Queries Sem Filtros Explícitos**: SELECT queries não filtram por user_id

### 11.3 Recomendações Principais

1. **Implementar verificação explícita de ownership** em todas as operações UPDATE/DELETE
2. **Adicionar filtros `.eq('user_id', user.id)`** em queries SELECT
3. **Validar IDs e tokens** antes de processar
4. **Melhorar políticas de storage** para avatares
5. **Adicionar logging de auditoria** para operações sensíveis

### 11.4 Nível de Segurança Atual

**Avaliação:** 🟡 **MÉDIO-ALTO**

- ✅ Backend (RLS) está seguro
- ⚠️ Frontend precisa melhorias para "defense in depth"
- ✅ Edge Functions implementadas corretamente
- ⚠️ Storage precisa ajustes menores

**Com as recomendações implementadas:** 🟢 **ALTO**

---

## 12. REFERÊNCIAS

- Supabase RLS Documentation: https://supabase.com/docs/guides/auth/row-level-security
- OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP Authorization Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html

