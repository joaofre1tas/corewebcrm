-- Remove fine and interest fields, add billing_type
-- Removed DROP statements for fine_percentage and interest_percentage
-- These columns are needed for configuring late payment fees
-- ALTER TABLE public.jobs
-- DROP COLUMN IF EXISTS fine_percentage,
-- DROP COLUMN IF EXISTS interest_percentage,
ADD COLUMN IF NOT EXISTS billing_type TEXT DEFAULT 'PIX';

-- Add comment
COMMENT ON COLUMN public.jobs.billing_type IS 'Forma de pagamento para cobranças geradas (PIX ou BOLETO)';


