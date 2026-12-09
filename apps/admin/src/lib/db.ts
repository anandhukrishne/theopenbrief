import { Pool } from 'pg'

const connectionString =
  process.env.DATABASE_URL_POOLED ||
  process.env.DATABASE_URL ||
  ''

const globalForPg = globalThis as unknown as { pgPool?: Pool }

// Reusable singleton PostgreSQL pool sized for serverless + Supabase pooler limits
export const db =
  globalForPg.pgPool ??
  new Pool({
    connectionString: connectionString || undefined,
    ssl: connectionString ? { rejectUnauthorized: false } : undefined,
    max: 1,
    idleTimeoutMillis: 2000,
    connectionTimeoutMillis: 5000,
    allowExitOnIdle: true,
  })

if (!globalForPg.pgPool) {
  globalForPg.pgPool = db
}

export interface UserProfile {
  id: string
  email: string
  name: string
  bio?: string
  avatar_url?: string
  beat?: string
  role: 'editor' | 'sub-editor' | 'writer'
  desk_track: string
  badge_label: string
  can_edit_badge: boolean
  direct_publish_sections: string[]
  created_at: string
  updated_at: string
}

export interface Edition {
  id: string
  title: string
  slug: string
  subtitle?: string
  description?: string
  editor_note?: string
  cover_image_url?: string
  theme_preset: 'christmas' | 'republic' | 'heritage' | 'monsoon' | 'midnight' | 'classic'
  accent_color?: string
  badge_text?: string
  status: 'draft' | 'published'
  article_ids?: string[]
  published_at: string
  created_at: string
  updated_at: string
}

let dbInitialized = false

/**
 * Initializes the verified schema in Supabase PostgreSQL if it does not exist yet.
 */
export async function initDb() {
  if (dbInitialized || !connectionString) return

  try {
    await db.query(`
      -- Profiles table (newsroom roster without plaintext passwords)
      CREATE TABLE IF NOT EXISTS public.profiles (
        id TEXT NOT NULL PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        bio TEXT DEFAULT '',
        avatar_url TEXT DEFAULT '',
        beat TEXT DEFAULT '',
        role TEXT NOT NULL DEFAULT 'writer',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      -- Articles table
      CREATE TABLE IF NOT EXISTS public.articles (
        id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        section TEXT NOT NULL DEFAULT 'journal',
        status TEXT NOT NULL DEFAULT 'published',
        excerpt TEXT DEFAULT '',
        content TEXT NOT NULL,
        cover_image_url TEXT DEFAULT '',
        cover_image_caption TEXT DEFAULT '',
        author_id TEXT NOT NULL,
        author_name TEXT NOT NULL DEFAULT 'TheOpenBrief Desk',
        author_bio TEXT DEFAULT '',
        author_avatar_url TEXT DEFAULT '',
        read_time_minutes INT DEFAULT 5,
        published_at TIMESTAMPTZ DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      -- Brute-force rate limiting table
      CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
        identifier TEXT NOT NULL PRIMARY KEY,
        failed_attempts INT NOT NULL DEFAULT 0,
        locked_until TIMESTAMPTZ,
        last_attempt TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      -- Ensure columns exist
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT '';
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '';
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS beat TEXT DEFAULT '';
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'writer';
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS desk_track TEXT NOT NULL DEFAULT 'general';
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS badge_label TEXT NOT NULL DEFAULT '';
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS can_edit_badge BOOLEAN NOT NULL DEFAULT false;
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS direct_publish_sections TEXT[] NOT NULL DEFAULT '{}';

      -- Retire 'admin' -> 'editor'
      UPDATE public.profiles
      SET role = 'editor',
          can_edit_badge = true,
          direct_publish_sections = ARRAY['journal', 'explainers', 'tech', 'cinebrief', 'general', 'standalone']
      WHERE role = 'admin';

      UPDATE public.profiles
      SET can_edit_badge = true,
          direct_publish_sections = CASE
            WHEN cardinality(direct_publish_sections) = 0
              THEN ARRAY['journal', 'explainers', 'tech', 'cinebrief', 'general', 'standalone']
            ELSE direct_publish_sections
          END
      WHERE role = 'editor';

      -- Special Editions table (curated commemorative issues like Christmas, Republic, etc.)
      CREATE TABLE IF NOT EXISTS public.editions (
        id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        subtitle TEXT DEFAULT '',
        description TEXT DEFAULT '',
        editor_note TEXT DEFAULT '',
        cover_image_url TEXT DEFAULT '',
        theme_preset TEXT DEFAULT 'christmas',
        accent_color TEXT DEFAULT '#B91C1C',
        badge_text TEXT DEFAULT 'SPECIAL EDITION',
        status TEXT NOT NULL DEFAULT 'published',
        article_ids JSONB DEFAULT '[]'::jsonb,
        published_at TIMESTAMPTZ DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      -- Add edition and story_of_the_day columns to articles if missing
      ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS edition_id UUID;
      ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS edition_slug TEXT DEFAULT '';
      ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS is_story_of_the_day BOOLEAN DEFAULT false;

      -- Newsletter subscribers table
      CREATE TABLE IF NOT EXISTS public.subscribers (
        id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'active',
        source TEXT DEFAULT 'about_page',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      -- This Day in History entries (written & published from Admin Studio)
      CREATE TABLE IF NOT EXISTS public.history_entries (
        id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT DEFAULT '',
        entry_date DATE DEFAULT CURRENT_DATE,
        year_label TEXT DEFAULT '',
        summary TEXT NOT NULL,
        content TEXT DEFAULT '',
        image_url TEXT DEFAULT '',
        image_caption TEXT DEFAULT '',
        link_url TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'published',
        author_id TEXT DEFAULT '',
        published_at TIMESTAMPTZ DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      ALTER TABLE public.history_entries ADD COLUMN IF NOT EXISTS slug TEXT DEFAULT '';
      ALTER TABLE public.history_entries ADD COLUMN IF NOT EXISTS entry_date DATE DEFAULT CURRENT_DATE;
      ALTER TABLE public.history_entries ADD COLUMN IF NOT EXISTS content TEXT DEFAULT '';
      ALTER TABLE public.history_entries ADD COLUMN IF NOT EXISTS image_caption TEXT DEFAULT '';

      -- Performance indexes for Supabase queries
      CREATE INDEX IF NOT EXISTS idx_articles_section_published ON public.articles(section, published_at DESC);
      CREATE INDEX IF NOT EXISTS idx_articles_slug ON public.articles(slug);
      CREATE INDEX IF NOT EXISTS idx_articles_author_id ON public.articles(author_id);
      CREATE INDEX IF NOT EXISTS idx_articles_edition_slug ON public.articles(edition_slug);
      CREATE INDEX IF NOT EXISTS idx_editions_slug ON public.editions(slug);
      CREATE INDEX IF NOT EXISTS idx_editions_status ON public.editions(status);
      CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
      CREATE INDEX IF NOT EXISTS idx_history_entries_status_published ON public.history_entries(status, published_at DESC);

      -- Ensure RLS policies exist for history_entries
      ALTER TABLE public.history_entries ENABLE ROW LEVEL SECURITY;
      DROP POLICY IF EXISTS "Public can view published history_entries" ON public.history_entries;
      CREATE POLICY "Public can view published history_entries"
        ON public.history_entries FOR SELECT
        USING (status = 'published');
      DROP POLICY IF EXISTS "Service role full access to history_entries" ON public.history_entries;
      CREATE POLICY "Service role full access to history_entries"
        ON public.history_entries FOR ALL
        USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
        WITH CHECK (true);

      -- Lock down private tables (profiles, subscribers, auth_rate_limits) via RLS: service_role only
      ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
      DROP POLICY IF EXISTS "Service role full access to profiles" ON public.profiles;
      CREATE POLICY "Service role full access to profiles"
        ON public.profiles FOR ALL
        USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
        WITH CHECK (true);

      ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;
      DROP POLICY IF EXISTS "Service role full access to subscribers" ON public.subscribers;
      CREATE POLICY "Service role full access to subscribers"
        ON public.subscribers FOR ALL
        USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
        WITH CHECK (true);

      ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;
      DROP POLICY IF EXISTS "Service role full access to auth_rate_limits" ON public.auth_rate_limits;
      CREATE POLICY "Service role full access to auth_rate_limits"
        ON public.auth_rate_limits FOR ALL
        USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
        WITH CHECK (true);

      -- Public can view published articles & editions only; drafts remain private
      ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
      DROP POLICY IF EXISTS "Public can view published articles" ON public.articles;
      CREATE POLICY "Public can view published articles"
        ON public.articles FOR SELECT
        USING (status = 'published');
      DROP POLICY IF EXISTS "Service role full access to articles" ON public.articles;
      CREATE POLICY "Service role full access to articles"
        ON public.articles FOR ALL
        USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
        WITH CHECK (true);

      ALTER TABLE public.editions ENABLE ROW LEVEL SECURITY;
      DROP POLICY IF EXISTS "Public can view published editions" ON public.editions;
      CREATE POLICY "Public can view published editions"
        ON public.editions FOR SELECT
        USING (status = 'published');
      DROP POLICY IF EXISTS "Service role full access to editions" ON public.editions;
      CREATE POLICY "Service role full access to editions"
        ON public.editions FOR ALL
        USING (auth.jwt() ->> 'role' = 'service_role' OR auth.role() = 'service_role')
        WITH CHECK (true);
    `)

    dbInitialized = true
  } catch (err: any) {
    console.warn('[Supabase DB] Schema init warning:', err?.message || err)
  }
}

/**
 * Retrieves or creates a profile for an authenticated user in Supabase.
 * The first registered profile is automatically granted the 'editor' role.
 */
export async function getOrCreateProfile(uid: string, email: string, defaultName?: string): Promise<UserProfile> {
  await initDb()

  const existing = await db.query('SELECT * FROM public.profiles WHERE id = $1', [uid])
  if (existing.rows.length > 0) {
    return existing.rows[0] as UserProfile
  }

  // Check if this is the first user
  const countRes = await db.query('SELECT COUNT(*) FROM public.profiles')
  const isFirstUser = parseInt(countRes.rows[0].count, 10) === 0
  const assignedRole = isFirstUser ? 'editor' : 'writer'
  const canEditBadge = isFirstUser
  const directSections = isFirstUser ? ['journal', 'explainers', 'tech', 'cinebrief', 'general', 'standalone'] : []
  const name = defaultName || email.split('@')[0] || 'Contributor'

  const insertRes = await db.query(
    `INSERT INTO public.profiles (id, email, name, role, can_edit_badge, direct_publish_sections)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email
     RETURNING *`,
    [uid, email, name, assignedRole, canEditBadge, directSections]
  )

  return insertRes.rows[0] as UserProfile
}
