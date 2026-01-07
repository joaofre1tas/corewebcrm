-- Add fields for automatic payment creation and NF tracking
ALTER TABLE public.jobs 
ADD COLUMN IF NOT EXISTS requires_nf BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS fine_percentage NUMERIC DEFAULT 2.0,
ADD COLUMN IF NOT EXISTS interest_percentage NUMERIC DEFAULT 0.033,
ADD COLUMN IF NOT EXISTS auto_create_payment BOOLEAN DEFAULT TRUE;

-- Add comments for documentation
COMMENT ON COLUMN public.jobs.requires_nf IS 'Se o projeto precisa de nota fiscal (deduz 6% visualmente)';
COMMENT ON COLUMN public.jobs.fine_percentage IS 'Percentual de multa por atraso (ex: 2.0 para 2%)';
COMMENT ON COLUMN public.jobs.interest_percentage IS 'Percentual de juros ao dia (ex: 0.033 para 0.033% ao dia)';
COMMENT ON COLUMN public.jobs.auto_create_payment IS 'Se deve criar cobrança automaticamente ao criar o projeto';


