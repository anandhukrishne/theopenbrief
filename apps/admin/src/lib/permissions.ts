export type UserRole = 'editor' | 'sub-editor' | 'writer'
export type DeskTrack = 'humanities' | 'tech' | 'general'

export interface PermissionProfile {
  id: string
  role: UserRole | string
  desk_track?: string
  badge_label?: string
  can_edit_badge?: boolean
  direct_publish_sections?: string[]
}

export const ALL_PUBLISH_SECTIONS = [
  'journal',
  'explainers',
  'tech',
  'cinebrief',
  'general',
  'standalone',
] as const

export function normalizeSectionSlug(section: string): string {
  const s = String(section || '').trim().toLowerCase()
  if (s === 'ob-plus' || s === 'openbrief-plus') return 'journal'
  if (s === 'tob-explainers') return 'explainers'
  if (s === 'technobrief') return 'tech'
  if (s === 'standalone') return 'general'
  return s || 'general'
}

export function canDirectPublish(
  profile: PermissionProfile | null | undefined,
  section: string
): boolean {
  if (!profile) return false
  if (profile.role === 'editor') return true
  if (profile.role !== 'sub-editor') return false

  const target = normalizeSectionSlug(section)
  const allowed = (profile.direct_publish_sections || []).map(normalizeSectionSlug)
  return allowed.includes(target)
}

export function canReviewAuthor(
  reviewer: PermissionProfile | null | undefined,
  authorDeskTrack?: string,
  authorRole?: string
): boolean {
  if (!reviewer) return false
  if (reviewer.role === 'editor') return true
  if (reviewer.role !== 'sub-editor') return false
  return (
    authorRole === 'writer' &&
    Boolean(reviewer.desk_track) &&
    reviewer.desk_track === (authorDeskTrack || 'general')
  )
}
