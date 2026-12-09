const CMS_URL = process.env.NEXT_PUBLIC_CMS_URL || 'https://admin.theopenbrief.app'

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
  authorBadgeLabel?: string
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
    authorBadgeLabel: item.author_badge_label || undefined,
    editionId: item.edition_id || undefined,
    editionSlug: item.edition_slug || undefined,
    isStoryOfTheDay: Boolean(item.is_story_of_the_day),
    publishedDate: item.published_at || item.created_at || new Date().toISOString(),
    readTime: Number(item.read_time_minutes || 5),
  }
}

export async function fetchArticles(sectionFilter?: string, limit?: number): Promise<Article[]> {
  try {
    const params = new URLSearchParams()
    if (sectionFilter) {
      params.append('section', sectionFilter)
    }
    if (limit && limit > 0) {
      params.append('limit', String(limit))
    }

    const tags = sectionFilter ? ['articles', `section:${sectionFilter}`] : ['articles']
    const res = await fetch(`${CMS_URL}/api/articles?${params.toString()}`, {
      next: { revalidate: 60, tags },
      headers: {
        Accept: 'application/json',
      },
    })

    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data.docs)) {
        return data.docs.map(normalizeArticle)
      }
    }
  } catch (err) {
    console.warn(`[CMS API] Failed to fetch articles (${CMS_URL}):`, (err as any)?.message)
  }

  return []
}

export async function fetchArticleBySlug(slug: string): Promise<Article | null> {
  try {
    const res = await fetch(`${CMS_URL}/api/articles?slug=${encodeURIComponent(slug)}`, {
      next: { revalidate: 60, tags: ['articles', `article:${slug}`] },
      headers: {
        Accept: 'application/json',
      },
    })

    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data.docs) && data.docs.length > 0) {
        return normalizeArticle(data.docs[0])
      }
    }
  } catch (err) {
    console.warn(`[CMS API] Error fetching slug '${slug}':`, (err as any)?.message)
  }

  return null
}

export async function fetchArticlesByAuthor(author: string): Promise<Article[]> {
  try {
    const res = await fetch(`${CMS_URL}/api/articles?author=${encodeURIComponent(author)}`, {
      next: { revalidate: 60, tags: ['articles', `author:${author}`] },
      headers: {
        Accept: 'application/json',
      },
    })

    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data.docs) && data.docs.length > 0) {
        return data.docs.map(normalizeArticle)
      }
    }
  } catch (err) {
    console.warn(`[CMS API] Failed to fetch articles by author '${author}':`, (err as any)?.message)
  }

  const all = await fetchArticles()
  const cleanTarget = author.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return all.filter((a) => {
    const aSlug = a.authorName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    return aSlug === cleanTarget || a.authorName.toLowerCase() === author.toLowerCase() || a.authorId === author
  })
}

export async function fetchEditions(): Promise<Edition[]> {
  try {
    const res = await fetch(`${CMS_URL}/api/editions`, {
      next: { revalidate: 3600, tags: ['editions'] },
      headers: {
        Accept: 'application/json',
      },
    })

    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data.editions)) {
        return data.editions.map(normalizeEdition)
      }
    }
  } catch (err) {
    console.warn(`[CMS API] Failed to fetch editions (${CMS_URL}):`, (err as any)?.message)
  }

  return []
}

export async function fetchEditionBySlug(slug: string): Promise<{ edition: Edition; articles: Article[] } | null> {
  try {
    const res = await fetch(`${CMS_URL}/api/editions?slug=${encodeURIComponent(slug)}`, {
      next: { revalidate: 3600, tags: ['editions', `edition:${slug}`] },
      headers: {
        Accept: 'application/json',
      },
    })

    if (res.ok) {
      const data = await res.json()
      if (data.edition) {
        return {
          edition: normalizeEdition(data.edition),
          articles: Array.isArray(data.articles) ? data.articles.map(normalizeArticle) : [],
        }
      }
    }
  } catch (err) {
    console.warn(`[CMS API] Error fetching edition slug '${slug}':`, (err as any)?.message)
  }

  return null
}

export interface HistoryEntry {
  id: string
  title: string
  slug: string
  entryDate: string
  yearLabel?: string
  summary: string
  content?: string
  imageUrl?: string
  imageCaption?: string
  linkUrl?: string
  authorName: string
  authorBio?: string
  authorAvatar?: string
  authorBeat?: string
  authorRole?: string
  authorBadgeLabel?: string
  readTime: number
  publishedDate: string
}

function normalizeHistoryEntry(item: any): HistoryEntry {
  const entryDate =
    item.entry_date ||
    (item.published_at ? String(item.published_at).slice(0, 10) : new Date().toISOString().slice(0, 10))
  const contentStr = String(item.content || '')
  const words = contentStr.trim() ? contentStr.trim().split(/\s+/).length : 0
  return {
    id: String(item.id),
    title: item.title,
    slug: item.slug || entryDate,
    entryDate,
    yearLabel: item.year_label || undefined,
    summary: item.summary,
    content: item.content || undefined,
    imageUrl: item.image_url || undefined,
    imageCaption: item.image_caption || undefined,
    linkUrl: item.link_url || undefined,
    authorName: item.author_name || 'TheOpenBrief Desk',
    authorBio: item.author_bio || undefined,
    authorAvatar: item.author_avatar_url || undefined,
    authorBeat: item.author_beat || undefined,
    authorRole: item.author_role || undefined,
    authorBadgeLabel: item.author_badge_label || undefined,
    readTime: Math.max(1, Math.ceil(words / 200)),
    publishedDate: item.published_at || new Date().toISOString(),
  }
}

export function getTodayISTDate(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
}

export async function fetchHistoryEntry(): Promise<HistoryEntry | null> {
  try {
    const today = getTodayISTDate()
    const res = await fetch(`${CMS_URL}/api/history?date=${encodeURIComponent(today)}`, {
      next: { revalidate: 60, tags: ['history'] },
      headers: {
        Accept: 'application/json',
      },
    })

    if (res.ok) {
      const data = await res.json()
      const item = data?.entry
      if (item && item.title && item.summary) {
        return normalizeHistoryEntry(item)
      }
    }
  } catch (err) {
    console.warn(`[CMS API] Failed to fetch history entry (${CMS_URL}):`, (err as any)?.message)
  }

  return null
}

export async function fetchHistoryByMonth(month: string, until: string): Promise<HistoryEntry[]> {
  try {
    const params = new URLSearchParams({ month, until })
    const res = await fetch(`${CMS_URL}/api/history?${params.toString()}`, {
      next: { revalidate: 60, tags: ['history'] },
      headers: {
        Accept: 'application/json',
      },
    })

    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.entries)) {
        return data.entries.filter((i: any) => i && i.title && i.summary).map(normalizeHistoryEntry)
      }
    }
  } catch (err) {
    console.warn(`[CMS API] Failed to fetch history month '${month}' (${CMS_URL}):`, (err as any)?.message)
  }

  return []
}

export async function fetchHistoryBySlug(slug: string): Promise<HistoryEntry | null> {
  try {
    const res = await fetch(`${CMS_URL}/api/history?slug=${encodeURIComponent(slug)}`, {
      next: { revalidate: 60, tags: ['history', `history:${slug}`] },
      headers: {
        Accept: 'application/json',
      },
    })

    if (res.ok) {
      const data = await res.json()
      const item = data?.entry
      if (item && item.title && item.summary) {
        return normalizeHistoryEntry(item)
      }
    }
  } catch (err) {
    console.warn(`[CMS API] Failed to fetch history entry '${slug}':`, (err as any)?.message)
  }

  return null
}

export async function fetchHistoryList(): Promise<HistoryEntry[]> {
  try {
    const res = await fetch(`${CMS_URL}/api/history?list=1`, {
      next: { revalidate: 60, tags: ['history'] },
      headers: {
        Accept: 'application/json',
      },
    })

    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.entries)) {
        return data.entries.filter((i: any) => i && i.title && i.summary).map(normalizeHistoryEntry)
      }
    }
  } catch (err) {
    console.warn(`[CMS API] Failed to fetch history list (${CMS_URL}):`, (err as any)?.message)
  }

  return []
}
