-- Create expense_categories table
CREATE TABLE IF NOT EXISTS public.expense_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id, name)
);

-- Enable RLS
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view their own categories" ON public.expense_categories;
CREATE POLICY "Users can view their own categories" ON public.expense_categories 
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own categories" ON public.expense_categories;
CREATE POLICY "Users can insert their own categories" ON public.expense_categories 
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own categories" ON public.expense_categories;
CREATE POLICY "Users can update their own categories" ON public.expense_categories 
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own categories" ON public.expense_categories;
CREATE POLICY "Users can delete their own categories" ON public.expense_categories 
    FOR DELETE USING (auth.uid() = user_id);

-- Insert default categories for existing users
-- Note: This will be handled by the frontend for new users


