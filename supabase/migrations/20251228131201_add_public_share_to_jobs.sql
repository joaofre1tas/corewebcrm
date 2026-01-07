-- Add public sharing fields to jobs table
ALTER TABLE public.jobs 
ADD COLUMN IF NOT EXISTS public_share_token UUID UNIQUE,
ADD COLUMN IF NOT EXISTS public_share_enabled BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN IF NOT EXISTS public_share_password TEXT;

-- Create unique index on public_share_token for faster lookups
CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_public_share_token ON public.jobs(public_share_token) 
WHERE public_share_token IS NOT NULL;

-- Add comments for documentation
COMMENT ON COLUMN public.jobs.public_share_token IS 'Token único para acesso público ao projeto';
COMMENT ON COLUMN public.jobs.public_share_enabled IS 'Se o compartilhamento público está habilitado';
COMMENT ON COLUMN public.jobs.public_share_password IS 'Hash da senha para proteção do link público (opcional)';

-- Create RLS policy to allow public access to shared jobs
DROP POLICY IF EXISTS "Public can view shared jobs" ON public.jobs;
CREATE POLICY "Public can view shared jobs" ON public.jobs
    FOR SELECT 
    USING (public_share_enabled = true AND public_share_token IS NOT NULL);

-- Create RLS policy to allow public access to comments of shared jobs
DROP POLICY IF EXISTS "Public can view comments of shared jobs" ON public.job_comments;
CREATE POLICY "Public can view comments of shared jobs" ON public.job_comments
    FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM public.jobs 
            WHERE jobs.id = job_comments.job_id 
            AND jobs.public_share_enabled = true 
            AND jobs.public_share_token IS NOT NULL
        )
    );

-- Create RLS policy to allow public access to activities of shared jobs
DROP POLICY IF EXISTS "Public can view activities of shared jobs" ON public.activities;
CREATE POLICY "Public can view activities of shared jobs" ON public.activities
    FOR SELECT 
    USING (
        entity_type = 'job' 
        AND EXISTS (
            SELECT 1 FROM public.jobs 
            WHERE jobs.id = activities.entity_id 
            AND jobs.public_share_enabled = true 
            AND jobs.public_share_token IS NOT NULL
        )
    );

