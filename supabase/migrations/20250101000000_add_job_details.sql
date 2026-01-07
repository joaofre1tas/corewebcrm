-- Adicionar campo description na tabela jobs
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS description TEXT;

-- Tabela de arquivos do projeto
CREATE TABLE IF NOT EXISTS public.job_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    file_type TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela de comentarios do projeto
CREATE TABLE IF NOT EXISTS public.job_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS para job_files
ALTER TABLE public.job_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their job files" ON public.job_files 
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their job files" ON public.job_files 
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their job files" ON public.job_files 
    FOR DELETE USING (auth.uid() = user_id);

-- RLS para job_comments
ALTER TABLE public.job_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their job comments" ON public.job_comments 
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their job comments" ON public.job_comments 
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their job comments" ON public.job_comments 
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their job comments" ON public.job_comments 
    FOR DELETE USING (auth.uid() = user_id);


