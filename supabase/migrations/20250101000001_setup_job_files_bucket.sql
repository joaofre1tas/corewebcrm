-- Insert the job-files bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('job-files', 'job-files', false)
ON CONFLICT (id) DO NOTHING;

-- Policy to allow authenticated users to view their job files
DROP POLICY IF EXISTS "Users can view their job files" ON storage.objects;
CREATE POLICY "Users can view their job files"
  ON storage.objects FOR SELECT
  USING ( bucket_id = 'job-files' AND auth.role() = 'authenticated' );

-- Policy to allow authenticated users to upload job files
DROP POLICY IF EXISTS "Users can upload job files" ON storage.objects;
CREATE POLICY "Users can upload job files"
  ON storage.objects FOR INSERT
  WITH CHECK ( bucket_id = 'job-files' AND auth.role() = 'authenticated' );

-- Policy to allow users to delete their own job files
DROP POLICY IF EXISTS "Users can delete their job files" ON storage.objects;
CREATE POLICY "Users can delete their job files"
  ON storage.objects FOR DELETE
  USING ( bucket_id = 'job-files' AND auth.role() = 'authenticated' );


