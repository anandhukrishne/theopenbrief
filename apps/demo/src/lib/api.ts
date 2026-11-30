import { db, initDb } from '@/lib/db'

export interface Article {
  id: string
  title: string
  slug: string
  section: 'journal' | 'explainers' | 'tech' | 'cinebrief' | 'standalone' | 'general' | 'editions'
  excerpt?: string
  content: string
  coverImage?: string
  coverImageCaption?: string
  authorId?: string
  authorName: string
  authorBio?: string
  authorAvatar?: string
  authorBeat?: string
  authorRole?: string
  editionId?: string
  editionSlug?: string
  isStoryOfTheDay?: boolean
  publishedDate: string
  readTime: number
}

export interface Edition {
  id: string
  title: string
  slug: string
  subtitle?: string
  description?: string
  editorNote?: string
  coverImage?: string
  themePreset: 'christmas' | 'republic' | 'heritage' | 'monsoon' | 'midnight' | 'classic'
  accentColor?: string
  badgeText?: string
  status: 'draft' | 'published'
  articleIds?: string[]
  publishedDate: string
}

const hasDatabase = Boolean(process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL)

function normalizeEdition(item: any): Edition {
  return {
    id: String(item.id || item.slug),
    title: item.title || 'Special Edition',
    slug: item.slug,
    subtitle: item.subtitle || '',
    description: item.description || '',
    editorNote: item.editor_note || '',
    coverImage: item.cover_image_url || undefined,
    themePreset: item.theme_preset || 'christmas',
    accentColor: item.accent_color || '#B91C1C',
    badgeText: item.badge_text || 'SPECIAL EDITION',
    status: item.status || 'published',
    articleIds: Array.isArray(item.article_ids) ? item.article_ids : [],
    publishedDate: item.published_at || item.created_at || new Date().toISOString(),
  }
}

function normalizeArticle(item: any): Article {
  let sec: 'journal' | 'explainers' | 'tech' | 'cinebrief' | 'standalone' | 'general' | 'editions' = 'standalone'
  const rawType = (item.section || '').toLowerCase()
  if (rawType === 'journal') sec = 'journal'
  else if (rawType === 'explainers') sec = 'explainers'
  else if (rawType === 'tech') sec = 'tech'
  else if (rawType === 'cinebrief' || rawType === 'cine') sec = 'cinebrief'
  else if (rawType === 'general' || rawType === 'standalone') sec = 'general'
  else if (rawType === 'editions' || rawType === 'edition') sec = 'editions'
  else sec = 'general'

  return {
    id: String(item.id || item.slug),
    title: item.title || 'Untitled Dispatch',
    slug: item.slug,
    section: sec,
    excerpt: item.excerpt || '',
    content: item.content || '',
    coverImage: item.cover_image_url || undefined,
    coverImageCaption: item.cover_image_caption || undefined,
    authorId: item.author_id || undefined,
    authorName: item.author_name || 'TheOpenBrief Desk',
    authorBio: item.author_bio || '',
    authorAvatar: item.author_avatar_url || undefined,
    authorBeat: item.author_beat || undefined,
    authorRole: item.author_role || undefined,
    editionId: item.edition_id || undefined,
    editionSlug: item.edition_slug || undefined,
    isStoryOfTheDay: Boolean(item.is_story_of_the_day),
    publishedDate: item.published_at || item.created_at || new Date().toISOString(),
    readTime: Number(item.read_time_minutes || 5),
  }
}

export async function fetchArticles(sectionFilter?: string, limit?: number): Promise<Article[]> {
  if (!hasDatabase) return []
  try {
    await initDb()
    const safeLimit = limit && limit > 0 ? Math.min(limit, 100) : 50
    let query = `
      SELECT a.id, a.title, a.slug, a.section, a.excerpt, a.cover_image_url, a.cover_image_caption,
             a.author_id, COALESCE(NULLIF(p.name, ''), a.author_name) AS author_name,
             COALESCE(NULLIF(p.bio, ''), a.author_bio) AS author_bio,
             COALESCE(NULLIF(p.avatar_url, ''), a.author_avatar_url) AS author_avatar_url,
             COALESCE(p.beat, '') AS author_beat, COALESCE(p.role, 'writer') AS author_role,
             a.read_time_minutes, a.published_at, a.is_story_of_the_day
      FROM articles a
      LEFT JOIN public.profiles p ON a.author_id = p.id
      WHERE a.status = 'published'`
    const values: any[] = []

    if (sectionFilter) {
      const normalized = sectionFilter.toLowerCase()
      if (normalized === 'general' || normalized === 'standalone') {
        query += ` AND a.section IN ('general', 'standalone')`
      } else {
        values.push(normalized)
        query += ` AND LOWER(a.section) = $${values.length}`
      }
    }

    values.push(safeLimit)
    query += ` ORDER BY a.published_at DESC LIMIT $${values.length}`

    const res = await db.query(query, values)
    return res.rows.map(normalizeArticle)
  } catch (err: any) {
    console.warn('[Demo DB] Failed to fetch articles:', err?.message)
    return []
  }
}

export async function fetchArticleBySlug(slug: string): Promise<Article | null> {
  if (!hasDatabase) return null
  try {
    await initDb()
    const res = await db.query(
      `SELECT a.*, COALESCE(NULLIF(p.name, ''), a.author_name) AS author_name,
              COALESCE(NULLIF(p.bio, ''), a.author_bio) AS author_bio,
              COALESCE(NULLIF(p.avatar_url, ''), a.author_avatar_url) AS author_avatar_url,
              COALESCE(p.beat, '') AS author_beat, COALESCE(p.role, 'writer') AS author_role
       FROM articles a
       LEFT JOIN public.profiles p ON a.author_id = p.id
       WHERE a.status = 'published' AND (a.slug = $1 OR LOWER(a.slug) = LOWER($1))
       LIMIT 1`,
      [slug.trim()]
    )
    if (res.rows.length > 0) {
      return normalizeArticle(res.rows[0])
    }
  } catch (err: any) {
    console.warn(`[Demo DB] Error fetching slug '${slug}':`, err?.message)
  }
  return null
}

export async function fetchArticlesByAuthor(author: string): Promise<Article[]> {
  const all = await fetchArticles(undefined, 100)
  const cleanTarget = author.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return all.filter((a) => {
    const aSlug = a.authorName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    return aSlug === cleanTarget || a.authorName.toLowerCase() === author.toLowerCase() || a.authorId === author
  })
}

export async function fetchEditions(): Promise<Edition[]> {
  if (!hasDatabase) return []
  try {
    await initDb()
    const res = await db.query(
      `SELECT * FROM public.editions WHERE status = 'published' ORDER BY published_at DESC`
    )
    return res.rows.map(normalizeEdition)
  } catch (err: any) {
    console.warn('[Demo DB] Failed to fetch editions:', err?.message)
    return []
  }
}

export async function fetchEditionBySlug(slug: string): Promise<{ edition: Edition; articles: Article[] } | null> {
  if (!hasDatabase) return null
  try {
    await initDb()
    const editionRes = await db.query(
      `SELECT * FROM public.editions WHERE status = 'published' AND (slug = $1 OR LOWER(slug) = LOWER($1)) LIMIT 1`,
      [slug.trim()]
    )
    if (editionRes.rows.length === 0) return null

    const editionRow = editionRes.rows[0]
    let articles: any[] = []
    const rawArticleIds = editionRow.article_ids || []
    const parsedIds: string[] = Array.isArray(rawArticleIds)
      ? rawArticleIds
      : typeof rawArticleIds === 'string'
      ? JSON.parse(rawArticleIds)
      : []

    if (parsedIds.length > 0) {
      const artRes = await db.query(
        `SELECT id, title, slug, section, status, excerpt, content, cover_image_url, cover_image_caption,
                author_id, author_name, author_bio, author_avatar_url, read_time_minutes, published_at
         FROM public.articles
         WHERE id = ANY($1::uuid[]) AND status = 'published'`,
        [parsedIds]
      )
      const artMap = new Map(artRes.rows.map((a: any) => [String(a.id), a]))
      parsedIds.forEach((artId) => {
        const found = artMap.get(String(artId))
        if (found) {
          articles.push(found)
          artMap.delete(String(artId))
        }
      })
    }

    const linkedRes = await db.query(
      `SELECT id, title, slug, section, status, excerpt, content, cover_image_url, cover_image_caption,
              author_id, author_name, author_bio, author_avatar_url, read_time_minutes, published_at
       FROM public.articles
       WHERE (edition_slug = $1 OR edition_id = $2) AND status = 'published'
       ORDER BY published_at DESC`,
      [editionRow.slug, editionRow.id]
    )

    const seenIds = new Set(articles.map((a) => String(a.id)))
    linkedRes.rows.forEach((a: any) => {
      if (!seenIds.has(String(a.id))) {
        articles.push(a)
      }
    })

    return {
      edition: normalizeEdition(editionRow),
      articles: articles.map(normalizeArticle),
    }
  } catch (err: any) {
    console.warn(`[Demo DB] Error fetching edition slug '${slug}':`, err?.message)
  }
  return null
}
