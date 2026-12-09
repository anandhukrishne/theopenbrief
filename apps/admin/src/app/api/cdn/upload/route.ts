import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabaseServer'

const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET || 'media'

async function ensurePublicBucket(supabase: ReturnType<typeof getSupabaseAdmin>) {
  const { data: buckets, error: listErr } = await supabase.storage.listBuckets()
  if (listErr) {
    throw new Error(`Failed to inspect Supabase Storage buckets: ${listErr.message}`)
  }

  const exists = buckets?.some((b) => b.name === BUCKET_NAME)
  if (!exists) {
    const { error: createErr } = await supabase.storage.createBucket(BUCKET_NAME, {
      public: true,
      allowedMimeTypes: ['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'image/avif'],
      fileSizeLimit: 10 * 1024 * 1024, // 10 MB
    })
    if (createErr && !createErr.message?.toLowerCase().includes('already exists')) {
      throw new Error(`Failed to create Supabase Storage bucket: ${createErr.message}`)
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    // 1. Verify authenticated staff session
    const user = await getAuthUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 })
    }

    // 2. Parse multipart form data
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const slug = (formData.get('slug') as string) || 'image'
    const folder = formData.get('folder') === 'avatars' ? 'avatars' : 'articles'

    if (!file) {
      return NextResponse.json({ error: 'No image file uploaded' }, { status: 400 })
    }

    const allowedTypes = new Set(['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'image/avif'])
    if (!allowedTypes.has(file.type)) {
      return NextResponse.json({ error: 'Unsupported image format' }, { status: 400 })
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Image exceeds maximum 10 MB size limit' }, { status: 400 })
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { error: 'Server configuration missing SUPABASE_SERVICE_ROLE_KEY for Supabase Storage uploads.' },
        { status: 500 }
      )
    }

    const supabase = getSupabaseAdmin()
    await ensurePublicBucket(supabase)

    // 3. Build clean path: articles/YYYY/MM/<slug>-<ts>.webp or avatars/<slug>-<ts>.webp
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const timestamp = Date.now()
    const cleanSlug =
      slug
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'image'

    const filePath =
      folder === 'avatars'
        ? `avatars/${cleanSlug}-${timestamp}.webp`
        : `articles/${year}/${month}/${cleanSlug}-${timestamp}.webp`

    const buffer = Buffer.from(await file.arrayBuffer())

    // 4. Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, buffer, {
        contentType: file.type || 'image/webp',
        cacheControl: '31536000',
        upsert: false,
      })

    if (uploadError) {
      console.error('Supabase Storage upload error:', uploadError)
      return NextResponse.json(
        { error: `Supabase Storage upload failed: ${uploadError.message}` },
        { status: 500 }
      )
    }

    // 5. Return permanent public URL
    const { data: publicUrlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath)

    return NextResponse.json({
      success: true,
      url: publicUrlData.publicUrl,
      path: filePath,
      bucket: BUCKET_NAME,
    })
  } catch (err: any) {
    console.error('Storage upload endpoint error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
