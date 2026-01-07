# Configuração da Integração com Asaas

Este documento descreve como configurar a integração com o Asaas no CoreWeb CRM.

## Variáveis de Ambiente Necessárias

As seguintes variáveis de ambiente devem ser configuradas no Supabase:

### 1. ASAAS_API_KEY (Obrigatória)

A chave de API do Asaas para autenticação nas requisições.

**Como obter:**
1. Acesse o painel do Asaas: https://www.asaas.com/
2. Vá em **Configurações** > **Integrações** > **API**
3. Copie sua **Chave de API** (Production ou Sandbox)

**Como configurar no Supabase:**
```bash
# Via CLI do Supabase
supabase secrets set ASAAS_API_KEY=sua_chave_aqui

# Ou via Dashboard do Supabase
# Settings > Edge Functions > Secrets > Add Secret
```

### 2. ASAAS_API_URL (Opcional)

URL base da API do Asaas. Se não configurada, usa o padrão de produção.

**Valores possíveis:**
- Produção: `https://api.asaas.com/v3` (padrão)
- Sandbox: `https://sandbox.asaas.com/v3`

**Como configurar:**
```bash
supabase secrets set ASAAS_API_URL=https://sandbox.asaas.com/v3
```

### 3. ASAAS_WEBHOOK_TOKEN (Opcional, Recomendado)

Token para validar requisições do webhook do Asaas. Recomendado para segurança.

**Como configurar:**
1. Gere um token seguro (ex: UUID ou string aleatória)
2. Configure no Supabase:
```bash
supabase secrets set ASAAS_WEBHOOK_TOKEN=seu_token_seguro_aqui
```

3. Configure no painel do Asaas:
   - Acesse **Configurações** > **Webhooks**
   - Adicione a URL do webhook: `https://seu-projeto.supabase.co/functions/v1/asaas-webhook`
   - Configure o token no header `x-asaas-token` ou `authorization`

## Edge Functions

### asaas-test

Edge Function responsável por:
- Criar clientes no Asaas
- Criar pagamentos/cobranças no Asaas
- Sincronizar dados entre Supabase e Asaas

**Endpoints:**
- Criar/Vincular Cliente: `POST /functions/v1/asaas-test` com `{ clientId }`
- Criar Pagamento: `POST /functions/v1/asaas-test` com `{ clientId, value, billingType, dueDate, description }`

### asaas-webhook

Edge Function responsável por:
- Receber eventos do Asaas (pagamentos, clientes)
- Atualizar status de pagamentos automaticamente
- Manter sincronização entre Asaas e Supabase

**Eventos suportados:**
- `PAYMENT_RECEIVED` - Pagamento recebido
- `PAYMENT_OVERDUE` - Pagamento vencido
- `PAYMENT_REFUNDED` - Pagamento estornado
- E outros eventos de pagamento do Asaas

## Fluxo de Integração

### 1. Criar Cliente

```typescript
// Frontend chama:
await syncClientToAsaas(clientId)

// Edge Function:
// 1. Busca cliente no Supabase
// 2. Cria cliente no Asaas via API
// 3. Atualiza asaas_customer_id no Supabase
```

### 2. Criar Pagamento

```typescript
// Frontend chama:
await createPayment({
  clientId,
  value: 100.00,
  billingType: 'PIX',
  dueDate: '2024-01-15',
  description: 'Serviço mensal'
})

// Edge Function:
// 1. Verifica se cliente está vinculado ao Asaas
// 2. Cria pagamento no Asaas via API
// 3. Salva pagamento no Supabase com asaas_payment_id
```

### 3. Atualização via Webhook

```typescript
// Asaas envia evento para:
POST https://seu-projeto.supabase.co/functions/v1/asaas-webhook

// Edge Function:
// 1. Valida token (se configurado)
// 2. Atualiza status do pagamento no Supabase
// 3. Retorna sucesso
```

## Troubleshooting

### Erro: "ASAAS_API_KEY não configurada"

**Solução:** Configure a variável `ASAAS_API_KEY` no Supabase.

### Erro: "Cliente não está vinculado ao Asaas"

**Solução:** 
1. Clique no botão "Vincular" na lista de clientes
2. Ou aguarde a sincronização automática ao criar um novo cliente

### Erro 401 no Webhook

**Solução:**
1. Verifique se o token está configurado corretamente
2. Confirme que o token no Asaas corresponde ao `ASAAS_WEBHOOK_TOKEN`
3. Verifique se a URL do webhook está correta

### Pagamentos não atualizam status automaticamente

**Solução:**
1. Verifique se o webhook está configurado no Asaas
2. Confirme que a URL do webhook está acessível
3. Verifique os logs da Edge Function no Supabase

## Testes

### Testar criação de cliente

```bash
curl -X POST https://seu-projeto.supabase.co/functions/v1/asaas-test \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{"clientId": "uuid-do-cliente"}'
```

### Testar criação de pagamento

```bash
curl -X POST https://seu-projeto.supabase.co/functions/v1/asaas-test \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "uuid-do-cliente",
    "value": 100.00,
    "billingType": "PIX",
    "dueDate": "2024-01-15",
    "description": "Teste"
  }'
```

## Status de Pagamentos

O sistema mapeia os status do Asaas para os status internos:

| Asaas Status | Status Interno |
|--------------|----------------|
| PENDING | pending |
| RECEIVED | paid |
| OVERDUE | overdue |
| REFUNDED | refunded |
| REFUSED | canceled |

## Segurança

- ✅ RLS (Row Level Security) sempre ativo
- ✅ Autenticação JWT obrigatória nas Edge Functions
- ✅ Validação de token no webhook (opcional mas recomendado)
- ✅ Nenhuma chave de API exposta no frontend

## Suporte

Para mais informações sobre a API do Asaas, consulte:
- Documentação: https://docs.asaas.com/
- Suporte: https://www.asaas.com/contato


