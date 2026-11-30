import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { getAuthUser } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json().catch(() => ({}))
    const { slug, section, previousSection } = body as {
      slug?: string
      section?: string
      previousSection?: string
    }

    revalidateTag('articles')
    revalidateTag('editions')
    revalidatePath('/')
    revalidatePath('/editions')
    revalidatePath('/articles/[slug]', 'page')
    revalidatePath('/authors/[author]', 'page')
    revalidatePath('/rss.xml')
    revalidatePath('/sitemap.xml')

    if (slug) {
      revalidateTag(`article:${slug}`)
      revalidatePath(`/articles/${slug}`)
    }
    if (section) {
      const normalized = section === 'standalone' ? 'general' : section
      revalidateTag(`section:${normalized}`)
      revalidatePath(`/${normalized}`)
    }
    if (previousSection && previousSection !== section) {
      const normalizedPrev = previousSection === 'standalone' ? 'general' : previousSection
      revalidateTag(`section:${normalizedPrev}`)
      revalidatePath(`/${normalizedPrev}`)
    }

    return NextResponse.json({ success: true, revalidated: true })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to revalidate integrated site cache' },
      { status: 500 }
    )
  }
}
