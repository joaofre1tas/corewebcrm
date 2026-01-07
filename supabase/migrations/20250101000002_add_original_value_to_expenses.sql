-- Add original_value field to expenses table
ALTER TABLE public.expenses
ADD COLUMN IF NOT EXISTS original_value NUMERIC;

-- Set original_value to current value for existing expenses
UPDATE public.expenses
SET original_value = value
WHERE original_value IS NULL;

-- Add comment
COMMENT ON COLUMN public.expenses.original_value IS 'Valor original da despesa antes de qualquer ajuste (juros/multas)';

