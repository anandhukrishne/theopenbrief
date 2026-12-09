import { NextRequest, NextResponse } from 'next/server'
import { db, initDb, getOrCreateProfile } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/profile - Fetch current user's profile
export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await getOrCreateProfile(user.uid, user.email || '', user.name || '')
    return NextResponse.json({ profile })
  } catch (err: any) {
    console.error('Error fetching profile:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// PUT /api/profile - Update current user's own profile (name, bio, avatar_url)
export async function PUT(req: NextRequest) {
  try {
    const user = await getAuthUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await initDb()
    const currentProfile = await getOrCreateProfile(user.uid, user.email || '', user.name || '')
    const body = await req.json()
    const { name, bio, avatar_url, beat, badge_label } = body

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    const cleanName = name.trim()
    const cleanBio = (bio || '').trim()
    const cleanAvatar = (avatar_url || '').trim()
    const cleanBeat = typeof beat === 'string' ? beat.trim() : undefined
    const canEditBadge = Boolean(currentProfile.can_edit_badge || currentProfile.role === 'editor')
    const cleanBadgeLabel =
      canEditBadge && typeof badge_label === 'string' ? badge_label.trim() : undefined

    const updates: string[] = ['name = $1', 'bio = $2', 'avatar_url = $3', 'updated_at = NOW()']
    const values: any[] = [cleanName, cleanBio, cleanAvatar]
    let idx = 4

    if (cleanBeat !== undefined) {
      updates.push(`beat = $${idx++}`)
      values.push(cleanBeat)
    }
    if (cleanBadgeLabel !== undefined) {
      updates.push(`badge_label = $${idx++}`)
      values.push(cleanBadgeLabel)
    }

    values.push(user.uid)
    const res = await db.query(
      `UPDATE profiles SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    // Cascade updates to articles authored by this user
    await db.query(
      `UPDATE articles
       SET author_name = $1, author_bio = $2, author_avatar_url = $3, updated_at = NOW()
       WHERE author_id = $4`,
      [cleanName, cleanBio, cleanAvatar, user.uid]
    )

    return NextResponse.json({ success: true, profile: res.rows[0] })
  } catch (err: any) {
    console.error('Error updating profile:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
