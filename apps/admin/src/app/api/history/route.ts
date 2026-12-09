import { NextRequest, NextResponse } from 'next/server'
import { db, initDb, getOrCreateProfile } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { canDirectPublish, canReviewAuthor } from '@/lib/permissions'

const WEB_APP_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://theopenbrief.app').replace(/\/$/, '')

async function triggerWebRevalidation(paths: string[] = ['/', '/general']) {
  const secret = process.env.REVALIDATION_SECRET
  if (!secret) return

  for (const path of paths) {
    try {
      await fetch(`${WEB_APP_URL}/api/revalidate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-revalidate-secret': secret,
        },
        body: JSON.stringify({ path }),
      })
    } catch (err) {
      console.warn('[Revalidate Trigger] Non-blocking revalidation failed:', (err as any)?.message)
    }
  }
}

function getTodayDateString() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
}

function normalizeSlug(raw: string, fallbackDate: string) {
  const clean = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '')
  return clean || fallbackDate
}

export async function GET(req: NextRequest) {
  try {
    await initDb()
    const { searchParams } = new URL(req.url)
    const all = searchParams.get('all') === '1'
    const list = searchParams.get('list') === '1'
    const month = searchParams.get('month')?.trim() || ''
    const untilParam = searchParams.get('until')?.trim() || ''
    const dateParam = searchParams.get('date')?.trim() || ''
    const slug = searchParams.get('slug')
    const todayDate = getTodayDateString()

    if (slug) {
      const cleanSlug = slug.trim().toLowerCase()
      const res = await db.query(
        `SELECT h.id, h.title, COALESCE(NULLIF(h.slug, ''), TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD')) AS slug,
                TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD') AS entry_date,
                h.year_label, h.summary, h.content, h.image_url, h.image_caption, h.link_url, h.status, h.published_at,
                h.author_id,
                COALESCE(NULLIF(p.name, ''), 'TheOpenBrief Desk') AS author_name,
                COALESCE(p.bio, '') AS author_bio,
                COALESCE(p.avatar_url, '') AS author_avatar_url,
                COALESCE(p.beat, '') AS author_beat,
                COALESCE(p.role, 'writer') AS author_role,
                COALESCE(p.badge_label, '') AS author_badge_label
         FROM public.history_entries h
         LEFT JOIN public.profiles p ON h.author_id = p.id
         WHERE h.status = 'published'
           AND (
             LOWER(h.slug) = $1
             OR TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD') = $1
           )
         ORDER BY h.published_at DESC
         LIMIT 1`,
        [cleanSlug]
      )
      return NextResponse.json({ entry: res.rows[0] || null })
    }

    if (all) {
      const user = await getAuthUser(req)
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const res = await db.query(
        `SELECT h.id, h.title, COALESCE(NULLIF(h.slug, ''), TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD')) AS slug,
                TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD') AS entry_date,
                h.year_label, h.summary, h.content, h.image_url, h.image_caption, h.link_url, h.status, h.author_id, h.published_at, h.created_at, h.updated_at,
                COALESCE(NULLIF(p.name, ''), 'TheOpenBrief Desk') AS author_name,
                COALESCE(p.desk_track, 'general') AS author_desk_track,
                COALESCE(p.role, 'writer') AS author_role
         FROM public.history_entries h
         LEFT JOIN public.profiles p ON h.author_id = p.id
         ORDER BY COALESCE(h.entry_date, h.published_at::date) DESC, h.published_at DESC, h.created_at DESC`
      )
      return NextResponse.json({ entries: res.rows })
    }

    if (/^\d{4}-\d{2}$/.test(month)) {
      const requestedUntil = /^\d{4}-\d{2}-\d{2}$/.test(untilParam) ? untilParam : todayDate
      const effectiveUntil = requestedUntil <= todayDate ? requestedUntil : todayDate
      const res = await db.query(
        `SELECT h.id, h.title, COALESCE(NULLIF(h.slug, ''), TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD')) AS slug,
                TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD') AS entry_date,
                h.year_label, h.summary, h.content, h.image_url, h.image_caption, h.link_url, h.status, h.published_at,
                h.author_id,
                COALESCE(NULLIF(p.name, ''), 'TheOpenBrief Desk') AS author_name,
                COALESCE(p.bio, '') AS author_bio,
                COALESCE(p.avatar_url, '') AS author_avatar_url,
                COALESCE(p.beat, '') AS author_beat,
                COALESCE(p.role, 'writer') AS author_role,
                COALESCE(p.badge_label, '') AS author_badge_label
         FROM public.history_entries h
         LEFT JOIN public.profiles p ON h.author_id = p.id
         WHERE h.status = 'published'
           AND TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM') = $1
           AND COALESCE(h.entry_date, h.published_at::date) <= $2::date
         ORDER BY COALESCE(h.entry_date, h.published_at::date) DESC, h.published_at DESC`,
        [month, effectiveUntil]
      )
      return NextResponse.json({ entries: res.rows })
    }

    if (list) {
      const res = await db.query(
        `SELECT h.id, h.title, COALESCE(NULLIF(h.slug, ''), TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD')) AS slug,
                TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD') AS entry_date,
                h.year_label, h.summary, h.content, h.image_url, h.image_caption, h.link_url, h.status, h.published_at,
                h.author_id,
                COALESCE(NULLIF(p.name, ''), 'TheOpenBrief Desk') AS author_name,
                COALESCE(p.bio, '') AS author_bio,
                COALESCE(p.avatar_url, '') AS author_avatar_url,
                COALESCE(p.beat, '') AS author_beat,
                COALESCE(p.role, 'writer') AS author_role,
                COALESCE(p.badge_label, '') AS author_badge_label
         FROM public.history_entries h
         LEFT JOIN public.profiles p ON h.author_id = p.id
         WHERE h.status = 'published'
           AND COALESCE(h.entry_date, h.published_at::date) <= $1::date
         ORDER BY COALESCE(h.entry_date, h.published_at::date) DESC, h.published_at DESC`,
        [todayDate]
      )
      return NextResponse.json({ entries: res.rows })
    }

    // Homepage: only return an entry scheduled for today's date
    const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) && dateParam <= todayDate ? dateParam : todayDate
    const res = await db.query(
      `SELECT h.id, h.title, COALESCE(NULLIF(h.slug, ''), TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD')) AS slug,
              TO_CHAR(COALESCE(h.entry_date, h.published_at::date), 'YYYY-MM-DD') AS entry_date,
              h.year_label, h.summary, h.content, h.image_url, h.image_caption, h.link_url, h.status, h.published_at,
              h.author_id,
              COALESCE(NULLIF(p.name, ''), 'TheOpenBrief Desk') AS author_name,
              COALESCE(p.bio, '') AS author_bio,
              COALESCE(p.avatar_url, '') AS author_avatar_url,
              COALESCE(p.beat, '') AS author_beat,
              COALESCE(p.role, 'writer') AS author_role
       FROM public.history_entries h
       LEFT JOIN public.profiles p ON h.author_id = p.id
       WHERE h.status = 'published'
         AND COALESCE(h.entry_date, h.published_at::date) = $1::date
       ORDER BY h.published_at DESC, h.created_at DESC
       LIMIT 1`,
      [targetDate]
    )

    return NextResponse.json({ entry: res.rows[0] || null })
  } catch (err: any) {
    console.error('Error fetching history entries:', err)
    return NextResponse.json({ error: err.message || 'Failed to load history entries' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Staff session required' }, { status: 401 })
    }

    await initDb()
    const profile = await getOrCreateProfile(user.uid, user.email, user.name || '')
    const canPublishHistory = canDirectPublish(profile, 'journal')
    const body = await req.json()
    const {
      id,
      title,
      slug = '',
      entry_date = '',
      year_label = '',
      summary,
      content = '',
      image_url = '',
      image_caption = '',
      link_url = '',
      status = 'published',
    } = body

    const cleanTitle = String(title || '').trim()
    const cleanSummary = String(summary || '').trim()
    const cleanContent = String(content || '').trim()
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(entry_date || '').trim())
      ? String(entry_date).trim()
      : getTodayDateString()
    let cleanSlug = normalizeSlug(String(slug || ''), cleanDate)
    const cleanYear = String(year_label || '').trim()
    const cleanImage = String(image_url || '').trim()
    const cleanCaption = String(image_caption || '').trim()
    const cleanLink = String(link_url || '').trim()
    const cleanStatus = canPublishHistory
      ? status === 'draft'
        ? 'draft'
        : status === 'pending_review'
          ? 'pending_review'
          : 'published'
      : status === 'draft'
        ? 'draft'
        : 'pending_review'

    if (!cleanTitle || !cleanSummary) {
      return NextResponse.json({ error: 'Title and summary are required.' }, { status: 400 })
    }

    // Ensure slug uniqueness
    const existingSlug = await db.query(
      'SELECT id FROM public.history_entries WHERE LOWER(slug) = LOWER($1) AND ($2::uuid IS NULL OR id <> $2::uuid)',
      [cleanSlug, id || null]
    )
    if (existingSlug.rows.length > 0) {
      cleanSlug = `${cleanSlug}-${Date.now().toString().slice(-4)}`
    }

    let savedRow
    if (id) {
      const existingRes = await db.query(
        `SELECT h.author_id, h.status, COALESCE(p.desk_track, 'general') AS author_desk_track, COALESCE(p.role, 'writer') AS author_role
         FROM public.history_entries h
         LEFT JOIN public.profiles p ON h.author_id = p.id
         WHERE h.id = $1`,
        [id]
      )
      if (existingRes.rows.length === 0) {
        return NextResponse.json({ error: 'History entry not found' }, { status: 404 })
      }
      const existing = existingRes.rows[0]
      const canEdit =
        profile.role === 'editor' ||
        existing.author_id === user.uid ||
        canReviewAuthor(profile, existing.author_desk_track, existing.author_role)
      if (!canEdit) {
        return NextResponse.json({ error: 'Forbidden: You do not have permission to edit this history entry.' }, { status: 403 })
      }
      const updateRes = await db.query(
        `UPDATE public.history_entries
         SET title = $1, slug = $2, entry_date = $3::date, year_label = $4, summary = $5, content = $6, image_url = $7, image_caption = $8, link_url = $9, status = $10, updated_at = NOW()
         WHERE id = $11
         RETURNING *, TO_CHAR(entry_date, 'YYYY-MM-DD') AS entry_date`,
        [cleanTitle, cleanSlug, cleanDate, cleanYear, cleanSummary, cleanContent, cleanImage, cleanCaption, cleanLink, cleanStatus, id]
      )
      if (updateRes.rows.length === 0) {
        return NextResponse.json({ error: 'History entry not found' }, { status: 404 })
      }
      savedRow = updateRes.rows[0]
    } else {
      const insertRes = await db.query(
        `INSERT INTO public.history_entries (title, slug, entry_date, year_label, summary, content, image_url, image_caption, link_url, status, author_id)
         VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *, TO_CHAR(entry_date, 'YYYY-MM-DD') AS entry_date`,
        [cleanTitle, cleanSlug, cleanDate, cleanYear, cleanSummary, cleanContent, cleanImage, cleanCaption, cleanLink, cleanStatus, user.uid]
      )
      savedRow = insertRes.rows[0]
    }

    if (cleanStatus === 'published') {
      await triggerWebRevalidation(['/', '/general', `/history/${savedRow.slug}`])
    }

    return NextResponse.json({ success: true, entry: savedRow })
  } catch (err: any) {
    console.error('Error saving history entry:', err)
    return NextResponse.json({ error: err.message || 'Failed to save history entry' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getAuthUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Staff session required' }, { status: 401 })
    }

    await initDb()
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'History entry ID is required' }, { status: 400 })
    }

    await db.query('DELETE FROM public.history_entries WHERE id = $1', [id])
    await triggerWebRevalidation(['/', '/general'])

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Error deleting history entry:', err)
    return NextResponse.json({ error: err.message || 'Failed to delete history entry' }, { status: 500 })
  }
}
