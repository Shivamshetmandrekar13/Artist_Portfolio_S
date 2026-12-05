-- ══════════════════════════════════════════════════════════════════
--  Supabase setup — Saish SMK Artspace portfolio
--  Run in: Supabase Dashboard → SQL Editor → New query → Run.
--
--  Safe to run more than once, and safe on an existing project: it only
--  creates what is missing, replaces the access policies, and seeds the
--  library without duplicating anything.
--
--  Security model: the public (anon / publishable key) can only READ
--  paintings and the library. Every write — admin edits, image uploads,
--  enquiries — happens on the server with the secret key, after the
--  server has checked the admin session or validated the enquiry.
-- ══════════════════════════════════════════════════════════════════

-- ── 1. Paintings ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.paintings (
  id            uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  title         text          NOT NULL,
  description   text          NOT NULL DEFAULT '',
  category      text          NOT NULL,
  tags          text[]        NOT NULL DEFAULT '{}',
  image_url     text          NOT NULL,
  year          integer,
  dimensions    text,
  is_available  boolean       NOT NULL DEFAULT true,
  price         numeric(12,2),
  created_at    timestamptz   NOT NULL DEFAULT now(),
  updated_at    timestamptz   NOT NULL DEFAULT now()
);

ALTER TABLE public.paintings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read paintings" ON public.paintings;
CREATE POLICY "Public can read paintings"
  ON public.paintings FOR SELECT TO anon, authenticated USING (true);

-- The old setup let anyone with the public key add, edit and delete
-- paintings. Writes now go through the server only.
DROP POLICY IF EXISTS "Allow insert paintings" ON public.paintings;
DROP POLICY IF EXISTS "Allow update paintings" ON public.paintings;
DROP POLICY IF EXISTS "Allow delete paintings" ON public.paintings;

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS paintings_updated_at ON public.paintings;
CREATE TRIGGER paintings_updated_at
  BEFORE UPDATE ON public.paintings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ── 2. Library: categories, tags and sizes the artist picks from ──
CREATE TABLE IF NOT EXISTS public.taxonomy (
  id          uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  kind        text        NOT NULL CHECK (kind IN ('category', 'tag', 'dimension')),
  name        text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS taxonomy_kind_name_key
  ON public.taxonomy (kind, lower(name));

ALTER TABLE public.taxonomy ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read taxonomy" ON public.taxonomy;
CREATE POLICY "Public can read taxonomy"
  ON public.taxonomy FOR SELECT TO anon, authenticated USING (true);

-- Starter set, plus everything the existing paintings already use.
INSERT INTO public.taxonomy (kind, name)
SELECT 'category', c FROM unnest(ARRAY[
  'Oil', 'Acrylic', 'Watercolor', 'Mixed Media', 'Charcoal', 'Pastel',
  'Gouache', 'Pencil', 'UV Mural', 'Mural', 'Digital', 'Other'
]) AS c
UNION
SELECT 'dimension', d FROM unnest(ARRAY[
  'A4 (8.3 × 11.7 in)', 'A3 (11.7 × 16.5 in)', '12 × 16 in', '16 × 20 in',
  '18 × 24 in', '24 × 36 in', '30 × 40 in', '36 × 48 in'
]) AS d
UNION
SELECT 'tag', t FROM unnest(ARRAY[
  'Portrait', 'Landscape', 'Still Life', 'Figurative', 'Interior',
  'Village Life', 'Goa', 'Culture', 'Nature', 'Master Study', 'Commission'
]) AS t
UNION
SELECT 'category', category FROM public.paintings WHERE category <> ''
UNION
SELECT 'dimension', dimensions FROM public.paintings WHERE coalesce(dimensions, '') <> ''
UNION
SELECT 'tag', t FROM public.paintings, unnest(tags) AS t WHERE t <> ''
ON CONFLICT DO NOTHING;

-- ── 3. Enquiries from the website forms ───────────────────────────
CREATE TABLE IF NOT EXISTS public.enquiries (
  id              uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at      timestamptz NOT NULL DEFAULT now(),
  type            text        NOT NULL CHECK (type IN ('artwork', 'commission', 'collaboration', 'other')),
  status          text        NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'closed')),
  name            text        NOT NULL,
  email           text        NOT NULL,
  phone           text,
  message         text        NOT NULL,
  budget          text,
  timeline        text,
  -- The artwork asked about. The title is copied so the enquiry still
  -- makes sense if the painting is later deleted.
  painting_id     uuid        REFERENCES public.paintings (id) ON DELETE SET NULL,
  painting_title  text,
  notes           text        NOT NULL DEFAULT '',
  email_sent      boolean     NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS enquiries_created_at_idx ON public.enquiries (created_at DESC);

-- RLS on with no policies: only the server (secret key) can read or
-- write enquiries. Visitors' contact details are never exposed.
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;

-- ── 4. Image storage ──────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'paintings',
  'paintings',
  true,
  10485760,  -- 10 MB (the admin panel compresses images before upload)
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET public = true,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public bucket: files are served by URL, so no read policy is needed
-- (and leaving it out stops anyone from listing the bucket's contents).
DROP POLICY IF EXISTS "Public read paintings storage" ON storage.objects;

-- Uploads use one-time signed URLs issued by the server to the admin.
DROP POLICY IF EXISTS "Anon can upload paintings" ON storage.objects;
DROP POLICY IF EXISTS "Anon can delete paintings" ON storage.objects;
