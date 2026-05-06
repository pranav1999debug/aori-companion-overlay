
CREATE TABLE public.memory_vault (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  device_id TEXT NOT NULL,
  image_url TEXT NOT NULL,
  thumb_url TEXT,
  source TEXT NOT NULL DEFAULT 'front',
  description TEXT NOT NULL DEFAULT '',
  faces JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags TEXT[] NOT NULL DEFAULT '{}',
  location_label TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_memory_vault_user_captured ON public.memory_vault (user_id, captured_at DESC);
CREATE INDEX idx_memory_vault_device_captured ON public.memory_vault (device_id, captured_at DESC);
CREATE INDEX idx_memory_vault_description_trgm ON public.memory_vault USING gin (to_tsvector('simple', description));

ALTER TABLE public.memory_vault ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own vault"
ON public.memory_vault FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users insert own vault"
ON public.memory_vault FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users update own vault"
ON public.memory_vault FOR UPDATE TO authenticated
USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users delete own vault"
ON public.memory_vault FOR DELETE TO authenticated
USING (user_id = auth.uid());
