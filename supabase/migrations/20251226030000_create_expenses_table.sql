-- Create expenses table
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    value NUMERIC NOT NULL,
    description TEXT NOT NULL,
    date DATE NOT NULL,
    category TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    due_date DATE,
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_interval INTEGER,
    recurrence_type TEXT,
    job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view their own expenses" ON public.expenses;
CREATE POLICY "Users can view their own expenses" ON public.expenses 
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own expenses" ON public.expenses;
CREATE POLICY "Users can insert their own expenses" ON public.expenses 
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own expenses" ON public.expenses;
CREATE POLICY "Users can update their own expenses" ON public.expenses 
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own expenses" ON public.expenses;
CREATE POLICY "Users can delete their own expenses" ON public.expenses 
    FOR DELETE USING (auth.uid() = user_id);

-- Add comments
COMMENT ON TABLE public.expenses IS 'Tabela de despesas do CRM';
COMMENT ON COLUMN public.expenses.category IS 'Categoria da despesa (Marketing, Servidor, Software, Salário, etc)';
COMMENT ON COLUMN public.expenses.payment_method IS 'Forma de pagamento (PIX, BOLETO, CARTAO, DINHEIRO)';
COMMENT ON COLUMN public.expenses.status IS 'Status da despesa (paid, pending, overdue)';
COMMENT ON COLUMN public.expenses.job_id IS 'Projeto vinculado (opcional)';


