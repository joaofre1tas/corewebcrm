-- Add fields for subscription management
ALTER TABLE public.jobs 
ADD COLUMN IF NOT EXISTS contract_end_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS asaas_subscription_id TEXT;

-- Add comments for documentation
COMMENT ON COLUMN public.jobs.contract_end_date IS 'Data de fim do contrato (obrigatorio para projetos recorrentes)';
COMMENT ON COLUMN public.jobs.asaas_subscription_id IS 'ID da assinatura criada no Asaas';


