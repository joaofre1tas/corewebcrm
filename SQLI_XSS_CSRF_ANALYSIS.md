# Análise de SQL Injection, XSS e CSRF - Relatório de Segurança

## Resumo Executivo

Este documento apresenta uma análise completa das vulnerabilidades relacionadas a SQL Injection, Cross-Site Scripting (XSS) e Cross-Site Request Forgery (CSRF) no projeto, identificando pontos fortes, vulnerabilidades e sugerindo correções.

---

## 1. SQL INJECTION

### 1.1 Status Geral

**Avaliação:** ✅ **SEGURO**

### 1.2 Análise Técnica

O projeto utiliza **Supabase Client** que é construído sobre **PostgREST**. O PostgREST utiliza automaticamente **queries parametrizadas** (prepared statements) para todas as operações de banco de dados.

#### 1.2.1 Como o Supabase Protege Contra SQL Injection

**Arquitetura:**
```
Frontend (React) 
  → Supabase JS Client 
  → PostgREST API 
  → PostgreSQL (queries parametrizadas)
```

**Todas as queries são convertidas para prepared statements:**

```typescript
// O que você escreve:
await supabase
  .from('clients')
  .select('*')
  .eq('id', clientId)

// O que PostgREST executa (equivalente):
// SELECT * FROM clients WHERE id = $1
// Parâmetro: [$1 = clientId] (parametrizado)
```

**Localização:** `src/lib/supabase/client.ts`, `src/stores/useCRMStore.tsx`

#### 1.2.2 Exemplos de Uso Seguro

✅ **SELECT Queries:**
```typescript
// src/stores/useCRMStore.tsx:176
const { data, error } = await supabase
  .from('clients')
  .select('*')
// ✅ Seguro - PostgREST usa prepared statements
```

✅ **INSERT Queries:**
```typescript
// src/stores/useCRMStore.tsx:314
await supabase
  .from('clients')
  .insert([{
    name: clientData.name,
    user_id: user?.id,
  }])
// ✅ Seguro - Valores são parametrizados
```

✅ **UPDATE Queries:**
```typescript
// src/stores/useCRMStore.tsx:356
await supabase
  .from('clients')
  .update({ name: updateData.name })
  .eq('id', id)
// ✅ Seguro - IDs e valores são parametrizados
```

✅ **DELETE Queries:**
```typescript
// src/stores/useCRMStore.tsx:395
await supabase
  .from('clients')
  .delete()
  .eq('id', id)
// ✅ Seguro - IDs são parametrizados
```

#### 1.2.3 Não Há SQL Raw no Código

**Verificação Realizada:**
- ✅ Nenhum uso de `.rpc()` com SQL raw encontrado
- ✅ Nenhum uso de `query()` ou SQL direto
- ✅ Apenas métodos do Supabase Client são usados
- ✅ TypeScript types garantem type safety

#### 1.2.4 Edge Functions

**Status:** ✅ **SEGURO**

Edge Functions também usam Supabase Client, que utiliza queries parametrizadas:

```typescript
// supabase/functions/asaas-test/index.ts:268-272
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_ANON_KEY') ?? '',
  { global: { headers: { Authorization: authHeader } } },
)
// ✅ Usa Supabase Client - queries parametrizadas
```

### 1.3 Conclusão sobre SQL Injection

**Vulnerabilidade:** ❌ **NENHUMA DETECTADA**

**Motivos:**
1. ✅ Supabase/PostgREST usa queries parametrizadas por padrão
2. ✅ Não há SQL raw no código
3. ✅ TypeScript fornece type safety
4. ✅ Todos os métodos do client são seguros

**Recomendação:**
- ✅ **MANTÉM** - A arquitetura atual é segura
- ✅ Continue usando apenas métodos do Supabase Client
- ⚠️ Se precisar usar `.rpc()` no futuro, garantir que procedures usem prepared statements

---

## 2. CROSS-SITE SCRIPTING (XSS)

### 2.1 Status Geral

**Avaliação:** 🟡 **PARCIALMENTE SEGURO - MELHORIAS NECESSÁRIAS**

### 2.2 Como React Protege (Baseline)

**React automaticamente escapa conteúdo renderizado:**

```typescript
// ✅ SEGURO - React escapa automaticamente
<p>{userInput}</p>
// Se userInput = "<script>alert('XSS')</script>"
// Renderiza como texto: &lt;script&gt;alert('XSS')&lt;/script&gt;
```

**Mas React NÃO protege em:**
- ❌ `dangerouslySetInnerHTML`
- ❌ `href` com valores dinâmicos
- ❌ `src` com valores dinâmicos
- ❌ Event handlers com valores dinâmicos

### 2.3 Vulnerabilidades XSS Identificadas

#### 2.3.1 ❌ CRÍTICO: URLs em Links (href)

**Localização:** Múltiplos arquivos

**Problema:**
URLs fornecidas pelo usuário são inseridas diretamente em atributos `href` sem validação ou sanitização:

```typescript
// src/pages/ClientDetail.tsx:407-414
{client.website && (
  <a
    href={client.website}  // ❌ VULNERÁVEL - pode ser javascript:alert('XSS')
    target="_blank"
    rel="noreferrer"
  >
    Site
  </a>
)}
```

**Riscos:**
- URLs maliciosas: `javascript:alert('XSS')`
- URLs com protocolos perigosos: `data:text/html,<script>alert('XSS')</script>`
- URLs que redirecionam para sites maliciosos

**Exemplo de Ataque:**
```javascript
// Atacante insere no campo "website":
website = "javascript:alert(document.cookie)"

// Quando renderizado:
<a href="javascript:alert(document.cookie)">Site</a>
// ✅ Clique executa JavaScript malicioso
```

**Outros Locais Afetados:**
- `client.website` - ClientDetail.tsx:408, Clients.tsx:332
- `job.contractLink` - ClientHistoryTable.tsx:145
- `client.visual_id_link`, `general_drive_link`, `access_doc_link` - ClientDetail.tsx:692

**Recomendações:**

1. **Validar URLs antes de renderizar:**
```typescript
// src/lib/security.ts
export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    // Apenas permitir http/https
    return ['http:', 'https:'].includes(parsed.protocol)
  } catch {
    return false
  }
}

export function sanitizeUrl(url: string): string | null {
  if (!isValidUrl(url)) return null
  return url
}
```

2. **Usar componente seguro:**
```typescript
// src/components/SafeLink.tsx
import { isValidUrl } from '@/lib/security'

interface SafeLinkProps {
  href: string
  children: React.ReactNode
  [key: string]: any
}

export function SafeLink({ href, children, ...props }: SafeLinkProps) {
  if (!isValidUrl(href)) {
    console.error('Invalid URL:', href)
    return <span>{children}</span>
  }
  
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" {...props}>
      {children}
    </a>
  )
}
```

3. **Usar em todos os lugares:**
```typescript
// ANTES (vulnerável):
<a href={client.website} target="_blank" rel="noreferrer">
  Site
</a>

// DEPOIS (seguro):
{client.website && isValidUrl(client.website) ? (
  <SafeLink href={client.website}>Site</SafeLink>
) : (
  <span className="text-muted-foreground">-</span>
)}
```

#### 2.3.2 ⚠️ MÉDIO: Instagram em Template String

**Localização:** `src/pages/ClientDetail.tsx:418`, `src/pages/Clients.tsx:351`

**Problema:**
Instagram é inserido em template string para criar URL:

```typescript
// src/pages/ClientDetail.tsx:418
href={`https://instagram.com/${client.instagram.replace('@', '')}`}
```

**Risco:**
Se `client.instagram` contiver caracteres especiais ou URL encoding, pode criar URL maliciosa:

```javascript
// Atacante insere:
instagram = "../evil.com"

// URL resultante:
href="https://instagram.com/../evil.com"
// Pode redirecionar para site malicioso
```

**Recomendação:**
```typescript
// src/lib/security.ts
export function sanitizeInstagram(instagram: string): string {
  // Remove @ e qualquer caractere que não seja alfanumérico, ponto, underscore
  const cleaned = instagram.replace('@', '').replace(/[^a-zA-Z0-9._]/g, '')
  return `https://instagram.com/${cleaned}`
}

// Uso:
href={sanitizeInstagram(client.instagram)}
```

#### 2.3.3 ✅ BOM: Conteúdo Textual Renderizado

**Status:** ✅ **SEGURO** (React escapa automaticamente)

**Exemplos Seguros:**

```typescript
// ✅ SEGURO - React escapa automaticamente
<p>{comment.content}</p>
<p>{job.description}</p>
<h1>{job.title}</h1>
<span>{client.name}</span>
```

**Localizações:**
- Comentários: `src/components/JobCommentsSection.tsx:192`, `src/pages/PublicJobView.tsx:379`
- Descrições: `src/pages/JobDetail.tsx:221`, `src/pages/PublicJobView.tsx:347`
- Nomes e títulos: Múltiplos arquivos

**Análise:**
- ✅ React automaticamente escapa conteúdo em `{variable}`
- ✅ Não há uso de `dangerouslySetInnerHTML` com dados do usuário
- ✅ `whitespace-pre-wrap` apenas preserva quebras de linha, não executa código

#### 2.3.4 ✅ BOM: dangerouslySetInnerHTML em Chart

**Localização:** `src/components/ui/chart.tsx:80`

```typescript
<style
  dangerouslySetInnerHTML={{
    __html: Object.entries(THEMES)
      .map(([theme, prefix]) => `...`)
      .join('\n'),
  }}
/>
```

**Análise:**
- ✅ Conteúdo é gerado pelo código, não por dados do usuário
- ✅ Não há entrada do usuário sendo inserida
- ✅ **SEGURO**

#### 2.3.5 ✅ BOM: Avatar URLs

**Localização:** `src/components/Layout.tsx:85`, `src/components/ProfileForm.tsx:196`

```typescript
<AvatarImage src={avatarUrl} />
```

**Análise:**
- ✅ URLs de avatar vêm do Supabase Storage
- ✅ Supabase valida e sanitiza URLs de storage
- ✅ **SEGURO** (mas pode melhorar com validação adicional)

**Recomendação (Opcional):**
Adicionar validação para garantir que é URL válida do Supabase:

```typescript
const isValidAvatarUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url)
    return parsed.hostname.includes('supabase.co') || 
           parsed.hostname.includes('supabase.in')
  } catch {
    return false
  }
}
```

### 2.4 Content Security Policy (CSP)

**Status:** ❌ **NÃO IMPLEMENTADO**

**Recomendação:**
Implementar CSP headers para proteger contra XSS:

```html
<!-- Em index.html ou via servidor -->
<meta http-equiv="Content-Security-Policy" 
  content="default-src 'self'; 
           script-src 'self' 'unsafe-inline' 'unsafe-eval'; 
           style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; 
           img-src 'self' data: https:; 
           font-src 'self' https://fonts.gstatic.com;
           connect-src 'self' https://*.supabase.co;">
```

**Nota:** Ajustar conforme necessário para permitir recursos externos legítimos.

---

## 3. CROSS-SITE REQUEST FORGERY (CSRF)

### 3.1 Status Geral

**Avaliação:** 🟡 **PARCIALMENTE PROTEGIDO - MELHORIAS NECESSÁRIAS**

### 3.2 Como Supabase Protege (Baseline)

**Supabase usa JWT tokens para autenticação:**

- ✅ Tokens são incluídos automaticamente nos headers `Authorization`
- ✅ Tokens são armazenados no `localStorage`
- ✅ Tokens são específicos por origem (Same-Origin Policy)

**Análise:**
- ✅ Requests ao Supabase incluem JWT token automaticamente
- ✅ Tokens não podem ser acessados por outros sites (Same-Origin Policy)
- ⚠️ Mas formulários HTML ainda podem ser vulneráveis se não houver proteção adicional

### 3.3 Vulnerabilidades CSRF Identificadas

#### 3.3.1 ⚠️ MÉDIO: Falta de Tokens CSRF em Formulários

**Problema:**
Formulários HTML podem ser submetidos por sites externos se o usuário estiver autenticado.

**Cenário de Ataque:**
```html
<!-- Site malicioso (evil.com) -->
<form action="https://seusite.com/api/update-client" method="POST">
  <input name="name" value="Cliente Hackeado">
  <input name="id" value="uuid-do-cliente">
</form>
<script>document.forms[0].submit()</script>
```

**Mitigação Atual:**
- ✅ Supabase requer JWT token no header (não funciona via form HTML simples)
- ✅ Cookies não são usados para autenticação
- ⚠️ Mas Edge Functions podem ser vulneráveis se não verificarem origem

#### 3.3.2 ✅ BOM: Edge Functions Verificam Autenticação

**Status:** ✅ **PROTEGIDO**

```typescript
// supabase/functions/asaas-test/index.ts:258-263
const authHeader = req.headers.get('Authorization')
if (!authHeader) {
  throw new Error('Missing Authorization header')
}

const { data: { user: currentUser } } = await supabase.auth.getUser()
// ✅ Verifica autenticação antes de processar
```

**Análise:**
- ✅ Requer header Authorization (não pode ser enviado por formulário HTML)
- ✅ Valida token JWT
- ✅ **SEGURO**

#### 3.3.3 ⚠️ MÉDIO: Webhook Sem Validação de Origem

**Localização:** `supabase/functions/asaas-webhook/index.ts`

**Problema:**
Webhook aceita requisições de qualquer origem (verifica apenas token):

```typescript
// supabase/functions/asaas-webhook/index.ts:68-79
if (WEBHOOK_TOKEN) {
  const token = req.headers.get('x-asaas-token') || req.headers.get('authorization')
  if (token !== WEBHOOK_TOKEN && !token?.includes(WEBHOOK_TOKEN)) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
    })
  }
}
```

**Análise:**
- ✅ Validação de token implementada
- ⚠️ Mas não verifica origem da requisição
- ⚠️ Se token for vazado, qualquer origem pode chamar o webhook

**Recomendação:**
Adicionar verificação de origem (se possível obter IP do Asaas):

```typescript
// Verificar se veio do Asaas (se possível obter IPs oficiais)
const asaasIPs = ['x.x.x.x', 'y.y.y.y'] // IPs do Asaas
const requestIP = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip')

// OU verificar User-Agent
const userAgent = req.headers.get('user-agent')
if (!userAgent?.includes('Asaas')) {
  return new Response(JSON.stringify({ error: 'Invalid origin' }), {
    status: 403,
  })
}
```

### 3.4 Recomendações para CSRF

#### 3.4.1 Implementar SameSite Cookies (Se Usar Cookies no Futuro)

Se no futuro usar cookies para autenticação:
```typescript
// Cookies devem ter SameSite=Strict
Set-Cookie: session=xxx; SameSite=Strict; Secure; HttpOnly
```

#### 3.4.2 Verificar Origin/Referer em Edge Functions

Adicionar verificação de origem para operações sensíveis:

```typescript
const origin = req.headers.get('origin')
const referer = req.headers.get('referer')

// Permitir apenas requisições da mesma origem
const allowedOrigins = [
  'https://seusite.com',
  'https://www.seusite.com',
]

if (origin && !allowedOrigins.includes(origin)) {
  return new Response(JSON.stringify({ error: 'Invalid origin' }), {
    status: 403,
  })
}
```

#### 3.4.3 Implementar Double Submit Cookie Pattern (Opcional)

Para formulários HTML, implementar tokens CSRF:

```typescript
// Gerar token CSRF
const csrfToken = crypto.randomUUID()

// Armazenar em cookie (httpOnly = false para JS acessar)
document.cookie = `csrf-token=${csrfToken}; SameSite=Strict`

// Incluir em formulários
<input type="hidden" name="_csrf" value={csrfToken} />

// Verificar no backend
const cookieToken = req.cookies['csrf-token']
const formToken = req.body._csrf

if (cookieToken !== formToken) {
  return new Response('CSRF token mismatch', { status: 403 })
}
```

**Nota:** Como o projeto usa Supabase (JWT), este passo é menos crítico, mas pode ser implementado como camada adicional.

---

## 4. VULNERABILIDADES POR CATEGORIA

### 4.1 SQL Injection

| Componente | Status | Risco | Ação Necessária |
|------------|--------|-------|-----------------|
| Supabase Client | ✅ Seguro | Nenhum | Nenhuma |
| Edge Functions | ✅ Seguro | Nenhum | Nenhuma |
| Queries SELECT | ✅ Seguro | Nenhum | Nenhuma |
| Queries INSERT | ✅ Seguro | Nenhum | Nenhuma |
| Queries UPDATE | ✅ Seguro | Nenhum | Nenhuma |
| Queries DELETE | ✅ Seguro | Nenhum | Nenhuma |

**Conclusão:** ✅ **NENHUMA VULNERABILIDADE ENCONTRADA**

### 4.2 XSS (Cross-Site Scripting)

| Componente | Status | Risco | Ação Necessária |
|------------|--------|-------|-----------------|
| Conteúdo textual (React) | ✅ Seguro | Nenhum | Nenhuma |
| URLs em href | ❌ Vulnerável | Alto | Validar URLs |
| Instagram URLs | ⚠️ Parcial | Médio | Sanitizar |
| Avatar URLs | ✅ Seguro | Baixo | Validação opcional |
| dangerouslySetInnerHTML | ✅ Seguro | Nenhum | Nenhuma |
| Content Security Policy | ❌ Não implementado | Médio | Implementar CSP |

**Conclusão:** 🟡 **VULNERABILIDADES ENCONTRADAS - CORREÇÃO NECESSÁRIA**

### 4.3 CSRF (Cross-Site Request Forgery)

| Componente | Status | Risco | Ação Necessária |
|------------|--------|-------|-----------------|
| Supabase API calls | ✅ Protegido | Baixo | Nenhuma |
| Edge Functions (auth) | ✅ Protegido | Baixo | Nenhuma |
| Webhook (token) | ⚠️ Parcial | Médio | Verificar origem |
| Formulários HTML | ⚠️ Parcial | Baixo | Tokens CSRF opcional |

**Conclusão:** 🟡 **PROTEÇÃO PARCIAL - MELHORIAS RECOMENDADAS**

---

## 5. RECOMENDAÇÕES PRIORIZADAS

### 5.1 Prioridade Alta (Implementar Imediatamente)

#### 5.1.1 Validar e Sanitizar URLs em href

**Arquivos Afetados:**
- `src/pages/ClientDetail.tsx`
- `src/pages/Clients.tsx`
- `src/components/ClientHistoryTable.tsx`

**Implementação:**

1. Criar utilitário de segurança:
```typescript
// src/lib/security.ts
export function isValidUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false
  
  try {
    const parsed = new URL(url)
    // Apenas permitir http e https
    return ['http:', 'https:'].includes(parsed.protocol)
  } catch {
    return false
  }
}

export function sanitizeUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (!isValidUrl(url)) {
    console.warn('Invalid URL rejected:', url)
    return null
  }
  return url
}
```

2. Criar componente SafeLink:
```typescript
// src/components/SafeLink.tsx
import { isValidUrl } from '@/lib/security'
import { cn } from '@/lib/utils'

interface SafeLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function SafeLink({ href, children, fallback, className, ...props }: SafeLinkProps) {
  if (!isValidUrl(href)) {
    return fallback ? <>{fallback}</> : null
  }
  
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={className}
      {...props}
    >
      {children}
    </a>
  )
}
```

3. Usar em todos os lugares:
```typescript
// ANTES:
<a href={client.website} target="_blank" rel="noreferrer">Site</a>

// DEPOIS:
{client.website ? (
  <SafeLink href={client.website} fallback={<span className="text-muted-foreground">-</span>}>
    Site
  </SafeLink>
) : (
  <span className="text-muted-foreground">-</span>
)}
```

#### 5.1.2 Sanitizar Instagram URLs

```typescript
// src/lib/security.ts
export function sanitizeInstagram(instagram: string): string {
  if (!instagram) return ''
  
  // Remove @ e caracteres não permitidos
  const cleaned = instagram
    .replace('@', '')
    .replace(/[^a-zA-Z0-9._]/g, '')
    .substring(0, 30) // Limite do Instagram
  
  return cleaned
}

// Uso:
href={`https://instagram.com/${sanitizeInstagram(client.instagram)}`}
```

### 5.2 Prioridade Média

#### 5.2.1 Implementar Content Security Policy

Adicionar meta tag em `index.html` ou configurar no servidor:

```html
<meta http-equiv="Content-Security-Policy" 
  content="default-src 'self'; 
           script-src 'self' 'unsafe-inline' 'unsafe-eval'; 
           style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; 
           img-src 'self' data: https: https://*.supabase.co; 
           font-src 'self' https://fonts.gstatic.com;
           connect-src 'self' https://*.supabase.co https://*.supabase.in;">
```

#### 5.2.2 Adicionar Verificação de Origem em Webhook

```typescript
// supabase/functions/asaas-webhook/index.ts
const origin = req.headers.get('origin')
const userAgent = req.headers.get('user-agent')

// Verificar se é do Asaas (ajustar conforme necessário)
if (userAgent && !userAgent.toLowerCase().includes('asaas')) {
  console.warn('Suspicious webhook request:', { origin, userAgent })
  // Continuar mesmo assim, mas logar para monitoramento
}
```

### 5.3 Prioridade Baixa (Melhorias Futuras)

#### 5.3.1 Implementar Tokens CSRF para Formulários

Apenas se houver formulários HTML que não usam Supabase diretamente.

#### 5.3.2 Adicionar Sanitização HTML (Se Permitir HTML no Futuro)

Se no futuro permitir HTML em comentários/descrições:

```typescript
import DOMPurify from 'dompurify'

export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'a'],
    ALLOWED_ATTR: ['href'],
  })
}

// Uso:
<div dangerouslySetInnerHTML={{ __html: sanitizeHtml(userContent) }} />
```

---

## 6. RESUMO EXECUTIVO

### 6.1 SQL Injection

**Status:** ✅ **SEGURO**

- ✅ Supabase/PostgREST usa queries parametrizadas
- ✅ Não há SQL raw no código
- ✅ Type safety fornecido por TypeScript
- ❌ **NENHUMA VULNERABILIDADE ENCONTRADA**

### 6.2 XSS (Cross-Site Scripting)

**Status:** 🟡 **VULNERABILIDADES ENCONTRADAS**

**Problemas:**
- ❌ URLs em `href` não são validadas (crítico)
- ⚠️ Instagram URLs podem ser manipuladas (médio)
- ❌ Content Security Policy não implementada (médio)

**Proteções Existentes:**
- ✅ React escapa conteúdo textual automaticamente
- ✅ Não há uso perigoso de `dangerouslySetInnerHTML`

**Ações Necessárias:**
1. Implementar validação de URLs antes de usar em `href`
2. Sanitizar URLs do Instagram
3. Implementar Content Security Policy

### 6.3 CSRF (Cross-Site Request Forgery)

**Status:** 🟡 **PARCIALMENTE PROTEGIDO**

**Proteções Existentes:**
- ✅ JWT tokens requerem header Authorization (não funciona via form HTML)
- ✅ Tokens são específicos por origem
- ✅ Edge Functions verificam autenticação

**Melhorias Recomendadas:**
- ⚠️ Adicionar verificação de origem em webhooks
- ⚠️ Implementar tokens CSRF (opcional, camada adicional)

---

## 7. CHECKLIST DE IMPLEMENTAÇÃO

### 7.1 SQL Injection
- [x] Usar apenas Supabase Client (não SQL raw)
- [x] Verificar que não há `.rpc()` com SQL inseguro
- [x] Type safety habilitado

### 7.2 XSS
- [x] React escapa conteúdo textual (automático)
- [ ] Validar URLs antes de usar em `href` ⚠️ **IMPLEMENTAR**
- [ ] Sanitizar URLs do Instagram ⚠️ **IMPLEMENTAR**
- [ ] Implementar Content Security Policy ⚠️ **IMPLEMENTAR**
- [x] Não usar `dangerouslySetInnerHTML` com dados do usuário

### 7.3 CSRF
- [x] JWT tokens requerem header Authorization
- [x] Edge Functions verificam autenticação
- [ ] Verificar origem em webhooks ⚠️ **IMPLEMENTAR**
- [ ] Tokens CSRF (opcional) ⚠️ **FUTURO**

---

## 8. REFERÊNCIAS

- OWASP XSS Prevention: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- OWASP CSRF Prevention: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP SQL Injection Prevention: https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
- Supabase Security: https://supabase.com/docs/guides/platform/security
- React Security: https://react.dev/learn/escape-hatches#dangerously-setting-the-inner-html

