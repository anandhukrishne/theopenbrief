import { NextRequest, NextResponse } from 'next/server'
import { db, initDb } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

const WEB_APP_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://theopenbrief.app').replace(/\/$/, '')

async function triggerHomeRevalidation() {
  const secret = process.env.REVALIDATION_SECRET
  if (!secret) return

  try {
    await fetch(`${WEB_APP_URL}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': secret,
      },
      body: JSON.stringify({ path: '/' }),
    })
  } catch (err) {
    console.warn('[Revalidate Trigger] Non-blocking revalidation failed:', (err as any)?.message)
  }
}

export async function GET(req: NextRequest) {
  try {
    await initDb()
    const { searchParams } = new URL(req.url)
    const all = searchParams.get('all') === '1'

    if (all) {
      const user = await getAuthUser(req)
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const res = await db.query(
        `SELECT id, title, year_label, summary, content, image_url, image_caption, link_url, status, author_id, published_at, created_at, updated_at
         FROM public.history_entries
         ORDER BY published_at DESC, created_at DESC
         LIMIT 50`
      )
      return NextResponse.json({ entries: res.rows })
    }

    const res = await db.query(
      `SELECT id, title, year_label, summary, content, image_url, image_caption, link_url, status, published_at
       FROM public.history_entries
       WHERE status = 'published'
       ORDER BY published_at DESC, created_at DESC
       LIMIT 1`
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
    const body = await req.json()
    const {
      id,
      title,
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
    const cleanYear = String(year_label || '').trim()
    const cleanImage = String(image_url || '').trim()
    const cleanCaption = String(image_caption || '').trim()
    const cleanLink = String(link_url || '').trim()
    const cleanStatus = status === 'draft' ? 'draft' : 'published'

    if (!cleanTitle || !cleanSummary) {
      return NextResponse.json({ error: 'Title and summary are required.' }, { status: 400 })
    }

    let savedRow
    if (id) {
      const updateRes = await db.query(
        `UPDATE public.history_entries
         SET title = $1, year_label = $2, summary = $3, content = $4, image_url = $5, image_caption = $6, link_url = $7, status = $8, updated_at = NOW()
         WHERE id = $9
         RETURNING *`,
        [cleanTitle, cleanYear, cleanSummary, cleanContent, cleanImage, cleanCaption, cleanLink, cleanStatus, id]
      )
      if (updateRes.rows.length === 0) {
        return NextResponse.json({ error: 'History entry not found' }, { status: 404 })
      }
      savedRow = updateRes.rows[0]
    } else {
      const insertRes = await db.query(
        `INSERT INTO public.history_entries (title, year_label, summary, content, image_url, image_caption, link_url, status, author_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [cleanTitle, cleanYear, cleanSummary, cleanContent, cleanImage, cleanCaption, cleanLink, cleanStatus, user.uid]
      )
      savedRow = insertRes.rows[0]
    }

    await triggerHomeRevalidation()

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
    await triggerHomeRevalidation()

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Error deleting history entry:', err)
    return NextResponse.json({ error: err.message || 'Failed to delete history entry' }, { status: 500 })
  }
}
