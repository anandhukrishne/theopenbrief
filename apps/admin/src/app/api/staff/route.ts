import { NextRequest, NextResponse } from 'next/server'
import { db, initDb } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabaseServer'
import { ALL_PUBLISH_SECTIONS, normalizeSectionSlug } from '@/lib/permissions'

// Helper to verify caller is strictly an editor (highest admin role)
async function requireEditor(req: NextRequest) {
  const user = await getAuthUser(req)
  if (!user) return null

  await initDb()
  const res = await db.query('SELECT role FROM public.profiles WHERE id = $1', [user.uid])
  if (res.rows.length === 0) return null

  const role = res.rows[0].role
  if (role !== 'editor') return null

  return { uid: user.uid, email: user.email, role }
}

// GET /api/staff: list all newsroom staff (editor only)
export async function GET(req: NextRequest) {
  try {
    const caller = await requireEditor(req)
    if (!caller) {
      return NextResponse.json({ error: 'Forbidden: Editor privilege required' }, { status: 403 })
    }

    const result = await db.query(
      `SELECT id, email, name, role, beat, desk_track, badge_label, can_edit_badge, direct_publish_sections, avatar_url, created_at, updated_at
       FROM public.profiles
       ORDER BY created_at ASC`
    )

    return NextResponse.json({ staff: result.rows, callerRole: caller.role, callerId: caller.uid })
  } catch (err: any) {
    console.error('Error fetching staff roster:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// POST /api/staff: grant new staff access (editor only)
export async function POST(req: NextRequest) {
  try {
    const caller = await requireEditor(req)
    if (!caller) {
      return NextResponse.json({ error: 'Forbidden: Editor privilege required' }, { status: 403 })
    }

    const body = await req.json()
    const {
      name,
      email,
      password,
      role = 'writer',
      beat = '',
      desk_track = 'general',
      badge_label = '',
      can_edit_badge,
      direct_publish_sections = [],
    } = body

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email, and password are required' }, { status: 400 })
    }

    const cleanName = String(name).trim()
    const cleanEmail = String(email).trim().toLowerCase()
    const cleanPassword = String(password).trim()
    const cleanRole = ['editor', 'sub-editor', 'writer'].includes(role) ? role : 'writer'
    const cleanBeat = String(beat).trim()
    const cleanDeskTrack = ['humanities', 'tech', 'general'].includes(String(desk_track))
      ? String(desk_track)
      : 'general'
    const cleanBadgeLabel = String(badge_label || '').trim()
    const cleanCanEditBadge =
      typeof can_edit_badge === 'boolean'
        ? can_edit_badge
        : cleanRole === 'editor' || cleanRole === 'sub-editor'
    const cleanDirectSections =
      cleanRole === 'editor'
        ? [...ALL_PUBLISH_SECTIONS]
        : cleanRole === 'sub-editor' && Array.isArray(direct_publish_sections)
          ? Array.from(new Set(direct_publish_sections.map((s: unknown) => normalizeSectionSlug(String(s)))))
          : []

    // Check if email already registered in profiles
    const existing = await db.query('SELECT id FROM public.profiles WHERE LOWER(email) = $1', [cleanEmail])
    if (existing.rows.length > 0) {
      return NextResponse.json({ error: 'A staff member with this email already exists' }, { status: 409 })
    }

    const supabase = getSupabaseAdmin()

    // 1. Create or update user in Supabase Auth (passwords securely hashed with bcrypt in auth.users)
    let authUserId = crypto.randomUUID()
    try {
      const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
        email: cleanEmail,
        password: cleanPassword,
        email_confirm: true,
        user_metadata: { name: cleanName, role: cleanRole },
      })

      if (authErr) {
        // If user already exists in auth.users, update their password
        if (authErr.message?.includes('already been registered') || authErr.message?.includes('exists')) {
          const { data: usersData } = await supabase.auth.admin.listUsers()
          const matchedUser = (usersData?.users as Array<{ id: string; email?: string }> | undefined)?.find(
            (u) => u.email?.toLowerCase() === cleanEmail
          )
          if (matchedUser) {
            authUserId = matchedUser.id
            await supabase.auth.admin.updateUserById(authUserId, {
              password: cleanPassword,
              user_metadata: { name: cleanName, role: cleanRole },
            })
          }
        } else {
          console.warn('[Supabase Auth] admin.createUser notice:', authErr.message)
        }
      } else if (authData?.user?.id) {
        authUserId = authData.user.id
      }
    } catch (e: any) {
      console.warn('[Supabase Auth] user creation note:', e?.message || e)
    }

    // 2. Insert into public.profiles (zero plaintext passwords)
    const insertRes = await db.query(
      `INSERT INTO public.profiles (id, email, name, role, beat, desk_track, badge_label, can_edit_badge, direct_publish_sections)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET
         email = EXCLUDED.email,
         name = EXCLUDED.name,
         role = EXCLUDED.role,
         beat = EXCLUDED.beat,
         desk_track = EXCLUDED.desk_track,
         badge_label = EXCLUDED.badge_label,
         can_edit_badge = EXCLUDED.can_edit_badge,
         direct_publish_sections = EXCLUDED.direct_publish_sections
       RETURNING id, email, name, role, beat, desk_track, badge_label, can_edit_badge, direct_publish_sections, created_at`,
      [
        authUserId,
        cleanEmail,
        cleanName,
        cleanRole,
        cleanBeat,
        cleanDeskTrack,
        cleanBadgeLabel,
        cleanCanEditBadge,
        cleanDirectSections,
      ]
    )

    return NextResponse.json({ success: true, member: insertRes.rows[0] })
  } catch (err: any) {
    console.error('Error creating staff credentials:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// PUT /api/staff: update a staff member's password, role, desk, badge, or section permissions (editor only)
export async function PUT(req: NextRequest) {
  try {
    const caller = await requireEditor(req)
    if (!caller) {
      return NextResponse.json({ error: 'Forbidden: Editor privilege required' }, { status: 403 })
    }

    const body = await req.json()
    const {
      id,
      password,
      role,
      name,
      beat,
      desk_track,
      badge_label,
      can_edit_badge,
      direct_publish_sections,
    } = body

    if (!id) {
      return NextResponse.json({ error: 'Member ID is required' }, { status: 400 })
    }

    // 1. If password was provided, update it securely in Supabase Auth (auth.users)
    if (password && String(password).trim().length > 0) {
      try {
        const supabase = getSupabaseAdmin()
        await supabase.auth.admin.updateUserById(id, {
          password: String(password).trim(),
        })
      } catch (e: any) {
        console.warn('[Supabase Auth] password update notice:', e?.message)
      }
    }

    // 2. Build dynamic update for public.profiles
    const updates: string[] = ['updated_at = NOW()']
    const values: any[] = [id]
    let paramIndex = 2

    if (role && ['editor', 'sub-editor', 'writer'].includes(role)) {
      updates.push(`role = $${paramIndex}`)
      values.push(role)
      paramIndex++
    }

    if (name && typeof name === 'string' && name.trim()) {
      updates.push(`name = $${paramIndex}`)
      values.push(name.trim())
      paramIndex++
    }

    if (beat !== undefined) {
      updates.push(`beat = $${paramIndex}`)
      values.push(String(beat).trim())
      paramIndex++
    }

    if (desk_track !== undefined && ['humanities', 'tech', 'general'].includes(String(desk_track))) {
      updates.push(`desk_track = $${paramIndex}`)
      values.push(String(desk_track))
      paramIndex++
    }

    if (badge_label !== undefined) {
      updates.push(`badge_label = $${paramIndex}`)
      values.push(String(badge_label).trim())
      paramIndex++
    }

    if (typeof can_edit_badge === 'boolean') {
      updates.push(`can_edit_badge = $${paramIndex}`)
      values.push(can_edit_badge)
      paramIndex++
    }

    if (Array.isArray(direct_publish_sections)) {
      const normalized = Array.from(
        new Set(direct_publish_sections.map((s: unknown) => normalizeSectionSlug(String(s))))
      )
      updates.push(`direct_publish_sections = $${paramIndex}`)
      values.push(normalized)
      paramIndex++
    }

    const updateQuery = `
      UPDATE public.profiles
      SET ${updates.join(', ')}
      WHERE id = $1
      RETURNING id, email, name, role, beat, desk_track, badge_label, can_edit_badge, direct_publish_sections, updated_at;
    `

    const result = await db.query(updateQuery, values)

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, member: result.rows[0] })
  } catch (err: any) {
    console.error('Error updating staff member:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// DELETE /api/staff: revoke staff access (editor only)
export async function DELETE(req: NextRequest) {
  try {
    const caller = await requireEditor(req)
    if (!caller) {
      return NextResponse.json({ error: 'Forbidden: Editor privilege required' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Member ID is required' }, { status: 400 })
    }

    if (id === caller.uid) {
      return NextResponse.json({ error: 'You cannot revoke your own access' }, { status: 400 })
    }

    // 1. Delete from Supabase Auth
    try {
      const supabase = getSupabaseAdmin()
      await supabase.auth.admin.deleteUser(id)
    } catch (e: any) {
      console.warn('[Supabase Auth] deleteUser notice:', e?.message)
    }

    // 2. Delete from public.profiles
    const res = await db.query('DELETE FROM public.profiles WHERE id = $1 RETURNING id, name', [id])

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: `Access revoked for ${res.rows[0].name}` })
  } catch (err: any) {
    console.error('Error revoking staff access:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
