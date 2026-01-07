-- Add name field to expenses table
ALTER TABLE public.expenses
ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT 'Despesa sem nome';

-- Update existing records to use description as name if name is not set
UPDATE public.expenses
SET name = description
WHERE name = 'Despesa sem nome';


