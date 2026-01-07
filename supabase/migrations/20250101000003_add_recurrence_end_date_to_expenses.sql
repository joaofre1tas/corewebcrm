-- Add recurrence_end_date field to expenses table
ALTER TABLE public.expenses
ADD COLUMN IF NOT EXISTS recurrence_end_date DATE;

-- Add comment
COMMENT ON COLUMN public.expenses.recurrence_end_date IS 'Data final da recorrência (opcional). Quando definida, a recorrência para nesta data.';

