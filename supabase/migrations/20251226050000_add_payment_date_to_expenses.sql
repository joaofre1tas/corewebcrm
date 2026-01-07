-- Add payment_date field to expenses table
ALTER TABLE public.expenses
ADD COLUMN IF NOT EXISTS payment_date DATE;


