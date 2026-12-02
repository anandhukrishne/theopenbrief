-- ==============================================================================
-- TheOpenBrief - VERIFIED SUPABASE SCHEMA
-- ==============================================================================

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id text NOT NULL,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  bio text DEFAULT ''::text,
  avatar_url text DEFAULT ''::text,
  beat text DEFAULT ''::text,
  role text NOT NULL DEFAULT 'writer'::text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id)
);

-- 2. Articles Table
CREATE TABLE IF NOT EXISTS public.articles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  section text NOT NULL DEFAULT 'journal'::text,
  status text NOT NULL DEFAULT 'published'::text,
  excerpt text DEFAULT ''::text,
  content text NOT NULL,
  cover_image_url text DEFAULT ''::text,
  cover_image_caption text DEFAULT ''::text,
  author_id text NOT NULL,
  author_name text NOT NULL DEFAULT 'TheOpenBrief Desk'::text,
  author_bio text DEFAULT ''::text,
  author_avatar_url text DEFAULT ''::text,
  read_time_minutes integer DEFAULT 5,
  published_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT articles_pkey PRIMARY KEY (id)
);

-- 3. Special Editions Table
CREATE TABLE IF NOT EXISTS public.editions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  subtitle text DEFAULT ''::text,
  description text DEFAULT ''::text,
  editor_note text DEFAULT ''::text,
  cover_image_url text DEFAULT ''::text,
  theme_preset text DEFAULT 'christmas'::text,
  accent_color text DEFAULT '#B91C1C'::text,
  badge_text text DEFAULT 'SPECIAL EDITION'::text,
  status text NOT NULL DEFAULT 'published'::text,
  article_ids jsonb DEFAULT '[]'::jsonb,
  published_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT editions_pkey PRIMARY KEY (id)
);

-- Ensure edition, story of the day, and draft indexing exist on articles
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS edition_id uuid;
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS edition_slug text DEFAULT ''::text;
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS is_story_of_the_day boolean DEFAULT false;
CREATE INDEX IF NOT EXISTS idx_articles_status_published_at ON public.articles (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_author_status ON public.articles (author_id, status);

-- 4. Brute-Force Rate Limiting Table
CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
  identifier text NOT NULL,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamp with time zone,
  last_attempt timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT auth_rate_limits_pkey PRIMARY KEY (identifier)
);

-- 5. Newsletter Subscribers Table
CREATE TABLE IF NOT EXISTS public.subscribers (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active'::text,
  source text DEFAULT 'about_page'::text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT subscribers_pkey PRIMARY KEY (id)
);

-- 5b. This Day in History Table
CREATE TABLE IF NOT EXISTS public.history_entries (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text DEFAULT ''::text,
  entry_date date DEFAULT CURRENT_DATE,
  year_label text DEFAULT ''::text,
  summary text NOT NULL,
  content text DEFAULT ''::text,
  image_url text DEFAULT ''::text,
  image_caption text DEFAULT ''::text,
  link_url text DEFAULT ''::text,
  status text NOT NULL DEFAULT 'published'::text,
  author_id text DEFAULT ''::text,
  published_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT history_entries_pkey PRIMARY KEY (id)
);
ALTER TABLE public.history_entries ADD COLUMN IF NOT EXISTS slug text DEFAULT ''::text;
ALTER TABLE public.history_entries ADD COLUMN IF NOT EXISTS entry_date date DEFAULT CURRENT_DATE;
ALTER TABLE public.history_entries ADD COLUMN IF NOT EXISTS content text DEFAULT ''::text;
ALTER TABLE public.history_entries ADD COLUMN IF NOT EXISTS image_caption text DEFAULT ''::text;

-- 6. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_articles_section_published ON public.articles(section, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON public.articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_author_id ON public.articles(author_id);
CREATE INDEX IF NOT EXISTS idx_articles_edition_slug ON public.articles(edition_slug);
CREATE INDEX IF NOT EXISTS idx_articles_status ON public.articles(status);
CREATE INDEX IF NOT EXISTS idx_editions_slug ON public.editions(slug);
CREATE INDEX IF NOT EXISTS idx_editions_status ON public.editions(status);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_subscribers_email ON public.subscribers(email);
CREATE INDEX IF NOT EXISTS idx_articles_story_of_the_day ON public.articles(is_story_of_the_day) WHERE is_story_of_the_day = true;

-- 7. Enable Row Level Security (RLS)
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.editions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.history_entries ENABLE ROW LEVEL SECURITY;

-- Public read access to published articles, editions, and history entries
DROP POLICY IF EXISTS "Public can view published articles" ON public.articles;
CREATE POLICY "Public can view published articles"
  ON public.articles FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS "Public can view published editions" ON public.editions;
CREATE POLICY "Public can view published editions"
  ON public.editions FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS "Public can view published history_entries" ON public.history_entries;
CREATE POLICY "Public can view published history_entries"
  ON public.history_entries FOR SELECT
  USING (status = 'published');

-- Service role full access to all tables
DROP POLICY IF EXISTS "Service role full access to articles" ON public.articles;
CREATE POLICY "Service role full access to articles"
  ON public.articles FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access to profiles" ON public.profiles;
CREATE POLICY "Service role full access to profiles"
  ON public.profiles FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access to editions" ON public.editions;
CREATE POLICY "Service role full access to editions"
  ON public.editions FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access to subscribers" ON public.subscribers;
CREATE POLICY "Service role full access to subscribers"
  ON public.subscribers FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access to auth_rate_limits" ON public.auth_rate_limits;
CREATE POLICY "Service role full access to auth_rate_limits"
  ON public.auth_rate_limits FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access to history_entries" ON public.history_entries;
CREATE POLICY "Service role full access to history_entries"
  ON public.history_entries FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
  WITH CHECK (true);

-- 8. Supabase Storage Bucket for Article Covers & Author Avatars
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media',
  'media',
  true,
  10485760,
  ARRAY['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read access for media bucket" ON storage.objects;
CREATE POLICY "Public read access for media bucket"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'media');

DROP POLICY IF EXISTS "Service role upload access for media bucket" ON storage.objects;
CREATE POLICY "Service role upload access for media bucket"
  ON storage.objects FOR ALL
  USING (bucket_id = 'media' AND (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role'))
  WITH CHECK (bucket_id = 'media');
