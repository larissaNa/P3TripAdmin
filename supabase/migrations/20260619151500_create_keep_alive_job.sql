-- Criar a tabela keep_alive
CREATE TABLE IF NOT EXISTS public.keep_alive (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status TEXT DEFAULT 'ping'
);

-- Habilitar RLS
ALTER TABLE public.keep_alive ENABLE ROW LEVEL SECURITY;

-- Política pública para permitir inserção externa via chave anon (para o GitHub Actions)
CREATE POLICY "Permitir inserção pública na keep_alive"
ON public.keep_alive
FOR INSERT
WITH CHECK (true);

-- Política pública para permitir exclusão externa via chave anon (para o GitHub Actions)
CREATE POLICY "Permitir exclusão pública na keep_alive"
ON public.keep_alive
FOR DELETE
USING (true);

-- Habilitar a extensão pg_cron se não estiver habilitada
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Remover job antigo se já existir para evitar duplicidade em novas migrações
-- Nota: pg_cron usa a função unschedule com o ID ou nome. No Supabase a tabela cron.job pode ser consultada.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('keep-alive-cron') FROM cron.job WHERE jobname = 'keep-alive-cron';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- Silenciar se a tabela cron.job ou o jobname não existirem
END;
$$;

-- Agendar o job interno de keep-alive
-- Roda todos os dias às 00:00 UTC
SELECT cron.schedule(
  'keep-alive-cron',
  '0 0 * * *',
  $$
  INSERT INTO public.keep_alive (status) VALUES ('cron_ping');
  DELETE FROM public.keep_alive WHERE created_at < now() - INTERVAL '7 days';
  $$
);
