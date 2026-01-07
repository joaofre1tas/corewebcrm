-- Ensure payments table exists with correct schema
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    value NUMERIC NOT NULL,
    billing_type TEXT NOT NULL,
    due_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    description TEXT,
    asaas_payment_id TEXT,
    asaas_invoice_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- If table already existed but was missing columns (causing issues in subsequent migrations), add them here safely
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS value NUMERIC DEFAULT 0;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS billing_type TEXT DEFAULT 'PIX';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS due_date DATE DEFAULT CURRENT_DATE;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS asaas_payment_id TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS asaas_invoice_url TEXT;

-- Enable RLS just in case it wasn't enabled
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
