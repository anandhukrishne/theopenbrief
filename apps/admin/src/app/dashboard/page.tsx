'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import WebPUploader from '@/components/WebPUploader'
import ThemeToggle from '@/components/ThemeToggle'
import { supabaseClient } from '@/lib/supabaseClient'
import { canDirectPublish, canReviewAuthor } from '@/lib/permissions'
import { compressImageToDataUrlWebP } from '@/lib/imageCompressor'

type RoleType = 'editor' | 'sub-editor' | 'writer'
type DeskTrackType = 'humanities' | 'tech' | 'general'

const SECTION_PERMISSION_OPTIONS = [
  { id: 'journal', label: 'OpenBrief Plus' },
  { id: 'explainers', label: 'TOB Explainers' },
  { id: 'tech', label: 'TechnoBrief' },
  { id: 'cinebrief', label: 'CinēBrief' },
  { id: 'general', label: 'General' },
] as const

interface UserProfile {
  id: string
  email: string
  name: string
  bio?: string
  beat?: string
  avatar_url?: string
  role: RoleType
  desk_track?: DeskTrackType | string
  badge_label?: string
  can_edit_badge?: boolean
  direct_publish_sections?: string[]
}

interface ArticleItem {
  id: string
  title: string
  slug: string
  section: 'journal' | 'explainers' | 'tech' | 'cinebrief' | 'standalone'
  status: string
  excerpt?: string
  content?: string
  cover_image_url?: string
  cover_image_caption?: string
  author_id?: string
  author_name: string
  author_bio?: string
  author_avatar_url?: string
  author_desk_track?: string
  author_role?: string
  is_story_of_the_day?: boolean
  read_time_minutes: number
  published_at: string
}

interface StaffMember {
  id: string
  email: string
  name: string
  role: RoleType
  beat?: string
  desk_track?: string
  badge_label?: string
  can_edit_badge?: boolean
  direct_publish_sections?: string[]
  created_at?: string
}

export default function Dashboard() {
  const router = useRouter()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inlineImageInputRef = useRef<HTMLInputElement>(null)
  const [uploadingInlineImage, setUploadingInlineImage] = useState(false)

  // User Profile & Role
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [profileName, setProfileName] = useState('')
  const [profileBio, setProfileBio] = useState('')
  const [profileBeat, setProfileBeat] = useState('')
  const [profileBadgeLabel, setProfileBadgeLabel] = useState('')
  const [profileAvatarUrl, setProfileAvatarUrl] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  // Current View
  const [activeTab, setActiveTab] = useState<'editor' | 'archive' | 'drafts' | 'history' | 'profile' | 'faq' | 'staff'>('editor')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [editorMode, setEditorMode] = useState<'edit' | 'split' | 'preview'>('edit')
  const [mobileCoverOpen, setMobileCoverOpen] = useState(true)
  const [showSlugMeta, setShowSlugMeta] = useState(false)
  const [mobileAddMemberOpen, setMobileAddMemberOpen] = useState(false)
  const [openArticleMenuId, setOpenArticleMenuId] = useState<string | null>(null)

  // Form Fields
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [section, setSection] = useState<'journal' | 'explainers' | 'tech' | 'cinebrief' | 'standalone'>('journal')
  const [isStoryOfTheDay, setIsStoryOfTheDay] = useState(false)
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [coverImageUrl, setCoverImageUrl] = useState('')
  const [coverImageCaption, setCoverImageCaption] = useState('')
  const [readTime, setReadTime] = useState(5)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingAuthorId, setEditingAuthorId] = useState<string | null>(null)
  const [editingStatus, setEditingStatus] = useState<'new' | 'draft' | 'pending_review' | 'published'>('new')

  // Status & Notifications
  const [publishing, setPublishing] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [publishMenuOpen, setPublishMenuOpen] = useState(false)
  const publishMenuRef = useRef<HTMLDivElement>(null)
  const [styleMenuOpen, setStyleMenuOpen] = useState(false)
  const [styleMenuPos, setStyleMenuPos] = useState<{ top: number; left: number }>({ top: 56, left: 16 })
  const styleMenuRef = useRef<HTMLDivElement>(null)
  const savedSnapshotRef = useRef<string>('')
  const historyRef = useRef<string[]>([''])
  const historyIdxRef = useRef<number>(0)
  const [purgingCache, setPurgingCache] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string; link?: string } | null>(null)
  const [drafts, setDrafts] = useState<ArticleItem[]>([])
  const [loadingDrafts, setLoadingDrafts] = useState(false)

  // Staff & Password Access State (Admin & Editor only)
  const [staffList, setStaffList] = useState<StaffMember[]>([])
  const [loadingStaff, setLoadingStaff] = useState(false)
  const [staffName, setStaffName] = useState('')
  const [staffEmail, setStaffEmail] = useState('')
  const [staffPassword, setStaffPassword] = useState('')
  const [staffRole, setStaffRole] = useState<RoleType>('writer')
  const [staffBeat, setStaffBeat] = useState('')
  const [staffDeskTrack, setStaffDeskTrack] = useState<DeskTrackType>('general')
  const [staffBadgeLabel, setStaffBadgeLabel] = useState('')
  const [staffCanEditBadge, setStaffCanEditBadge] = useState(false)
  const [staffDirectSections, setStaffDirectSections] = useState<string[]>([])
  const [savingStaff, setSavingStaff] = useState(false)
  const [editingStaffMember, setEditingStaffMember] = useState<StaffMember | null>(null)
  const [editPasswordValue, setEditPasswordValue] = useState('')
  const [editRoleValue, setEditRoleValue] = useState<RoleType>('writer')
  const [editDeskTrackValue, setEditDeskTrackValue] = useState<DeskTrackType>('general')
  const [editBadgeLabelValue, setEditBadgeLabelValue] = useState('')
  const [editCanEditBadgeValue, setEditCanEditBadgeValue] = useState(false)
  const [editDirectSectionsValue, setEditDirectSectionsValue] = useState<string[]>([])
  const [updatingStaff, setUpdatingStaff] = useState(false)
  const [staffRoleMenuOpen, setStaffRoleMenuOpen] = useState(false)
  const staffRoleMenuRef = useRef<HTMLDivElement>(null)
  const [editRoleMenuOpen, setEditRoleMenuOpen] = useState(false)
  const editRoleMenuRef = useRef<HTMLDivElement>(null)

  // Initialize baseline snapshot & native beforeunload prompt for unsaved edits
  const getCurrentSnapshot = () =>
    JSON.stringify({
      title,
      slug,
      section,
      isStoryOfTheDay,
      excerpt,
      content,
      coverImageUrl,
      coverImageCaption,
      readTime,
    })

  useEffect(() => {
    if (!savedSnapshotRef.current) {
      savedSnapshotRef.current = JSON.stringify({
        title: '',
        slug: '',
        section: 'journal',
        isStoryOfTheDay: false,
        excerpt: '',
        content: '',
        coverImageUrl: '',
        coverImageCaption: '',
        readTime: 5,
      })
    }
  }, [])

  const hasUnsavedChanges = Boolean(savedSnapshotRef.current) && getCurrentSnapshot() !== savedSnapshotRef.current

  // Switch Published/Draft status to Editing immediately on any single character change
  useEffect(() => {
    if (!savedSnapshotRef.current) return
    if (getCurrentSnapshot() !== savedSnapshotRef.current && editingStatus !== 'new') {
      setEditingStatus('new')
    }
  }, [title, slug, section, isStoryOfTheDay, excerpt, content, coverImageUrl, coverImageCaption, readTime])

  // Prompt user natively before exiting if there are unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

  // Auto-dismiss status/success notifications after 15 seconds
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 15000)
    return () => clearTimeout(timer)
  }, [message])

  // Close profile dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (publishMenuRef.current && !publishMenuRef.current.contains(e.target as Node)) {
        setPublishMenuOpen(false)
      }
      if (styleMenuRef.current && !styleMenuRef.current.contains(e.target as Node)) {
        setStyleMenuOpen(false)
      }
      if (staffRoleMenuRef.current && !staffRoleMenuRef.current.contains(e.target as Node)) {
        setStaffRoleMenuOpen(false)
      }
      if (editRoleMenuRef.current && !editRoleMenuRef.current.contains(e.target as Node)) {
        setEditRoleMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Archive State
  const [articles, setArticles] = useState<ArticleItem[]>([])
  const [loadingArticles, setLoadingArticles] = useState(false)
  const [archiveFilter, setArchiveFilter] = useState<'all' | 'journal' | 'explainers' | 'tech' | 'cinebrief' | 'standalone'>('all')

  // Live Metrics
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0
  const calculatedReadTime = Math.max(1, Math.ceil(wordCount / 200))

  useEffect(() => {
    setReadTime(calculatedReadTime)
  }, [calculatedReadTime])

  const [sessionChecked, setSessionChecked] = useState(false)

  // Load user profile
  const loadProfile = async () => {
    try {
      const res = await fetch('/api/profile')
      if (res.ok) {
        const data = await res.json()
        if (data.profile) {
          setProfile(data.profile)
          setProfileName(data.profile.name)
          setProfileBio(data.profile.bio || '')
          setProfileBeat(data.profile.beat || '')
          setProfileBadgeLabel(data.profile.badge_label || '')
          setProfileAvatarUrl(data.profile.avatar_url || '')
          try {
            localStorage.setItem('openbrief_cached_profile', JSON.stringify(data.profile))
          } catch { }
        }
      } else if (res.status === 401) {
        try {
          localStorage.removeItem('openbrief_cached_profile')
        } catch { }
        router.replace('/login')
      }
    } catch (err) {
      console.error('Failed to fetch profile:', err)
    } finally {
      setSessionChecked(true)
    }
  }

  useEffect(() => {
    try {
      const cached = localStorage.getItem('openbrief_cached_profile')
      if (cached) {
        const parsed = JSON.parse(cached)
        if (parsed?.name) {
          setProfile(parsed)
          setProfileName(parsed.name)
          setProfileBio(parsed.bio || '')
          setProfileBeat(parsed.beat || '')
          setProfileAvatarUrl(parsed.avatar_url || '')
        }
      }
    } catch { }

    loadProfile()
    fetchArchive()
    fetchDrafts()
    fetchStaff()
  }, [])

  // Refresh Supabase session cookie whenever auth state is confirmed
  useEffect(() => {
    let subscription: any = null
    try {
      const { data } = supabaseClient.auth.onAuthStateChange(async (_event, session) => {
        if (!sessionChecked || profile !== null) return
        if (session?.access_token) {
          try {
            await fetch('/api/auth/session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ accessToken: session.access_token }),
            })
            await loadProfile()
          } catch (e) {
            console.error('Supabase session sync failed', e)
          }
        }
      })
      subscription = data?.subscription
    } catch (_) {
      // Server session cookie takes precedence
    }
    return () => {
      subscription?.unsubscribe?.()
    }
  }, [sessionChecked, profile])

  // Load articles for archive
  const fetchArchive = async () => {
    setLoadingArticles(true)
    try {
      const res = await fetch('/api/articles')
      if (res.ok) {
        const data = await res.json()
        setArticles(data.docs || [])
      }
    } catch (err) {
      console.error('Failed to load articles:', err)
    } finally {
      setLoadingArticles(false)
    }
  }

  // Load saved drafts & pending reviews
  const fetchDrafts = async () => {
    setLoadingDrafts(true)
    try {
      const res = await fetch('/api/articles?status=drafts_and_review')
      if (res.ok) {
        const data = await res.json()
        setDrafts(data.docs || [])
      }
    } catch (err) {
      console.error('Failed to load drafts:', err)
    } finally {
      setLoadingDrafts(false)
    }
  }

  // Load newsroom staff roster
  const fetchStaff = async () => {
    setLoadingStaff(true)
    try {
      const res = await fetch('/api/staff')
      if (res.ok) {
        const data = await res.json()
        setStaffList(data.staff || [])
      }
    } catch (err) {
      console.error('Failed to load staff roster:', err)
    } finally {
      setLoadingStaff(false)
    }
  }

  // This Day in History State
  const [historyEntries, setHistoryEntries] = useState<Array<{
    id: string
    title: string
    slug?: string
    entry_date?: string
    year_label?: string
    summary: string
    content?: string
    image_url?: string
    image_caption?: string
    link_url?: string
    status: string
    published_at: string
  }>>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [savingHistory, setSavingHistory] = useState(false)
  const [historyEditId, setHistoryEditId] = useState<string | null>(null)
  const [historyTitle, setHistoryTitle] = useState('')
  const [historyEntryDate, setHistoryEntryDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [historySlug, setHistorySlug] = useState(() => new Date().toISOString().slice(0, 10))
  const [historySlugTouched, setHistorySlugTouched] = useState(false)
  const [historyYear, setHistoryYear] = useState('')
  const [historySummary, setHistorySummary] = useState('')
  const [historyContent, setHistoryContent] = useState('')
  const [historyEditorMode, setHistoryEditorMode] = useState<'edit' | 'preview'>('edit')
  const historyTextareaRef = useRef<HTMLTextAreaElement>(null)
  const [historyImageUrl, setHistoryImageUrl] = useState('')
  const [historyImageCaption, setHistoryImageCaption] = useState('')
  const [historyLinkUrl, setHistoryLinkUrl] = useState('')

  const fetchHistory = async () => {
    setLoadingHistory(true)
    try {
      const res = await fetch('/api/history?all=1')
      if (res.ok) {
        const data = await res.json()
        setHistoryEntries(data.entries || [])
      }
    } catch (err) {
      console.error('Failed to load history entries:', err)
    } finally {
      setLoadingHistory(false)
    }
  }

  const resetHistoryForm = () => {
    const today = new Date().toISOString().slice(0, 10)
    setHistoryEditId(null)
    setHistoryTitle('')
    setHistoryEntryDate(today)
    setHistorySlug(today)
    setHistorySlugTouched(false)
    setHistoryYear('')
    setHistorySummary('')
    setHistoryContent('')
    setHistoryEditorMode('edit')
    setHistoryImageUrl('')
    setHistoryImageCaption('')
    setHistoryLinkUrl('')
  }

  const insertHistoryMarkdown = (before: string, after: string = '') => {
    const apply = () => {
      const textarea = historyTextareaRef.current
      if (!textarea) return
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const selected = historyContent.substring(start, end)
      const replacement = before + selected + after
      setHistoryContent(historyContent.substring(0, start) + replacement + historyContent.substring(end))
      setTimeout(() => {
        textarea.focus()
        textarea.setSelectionRange(start + before.length, end + before.length)
      }, 0)
    }
    if (historyEditorMode === 'preview') {
      setHistoryEditorMode('edit')
      setTimeout(apply, 20)
    } else {
      apply()
    }
  }

  const insertHistoryList = (type: 'ul' | 'ol') => {
    const apply = () => {
      const textarea = historyTextareaRef.current
      if (!textarea) return
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const lineStart = historyContent.lastIndexOf('\n', Math.max(0, start - 1)) + 1
      const nextNewline = historyContent.indexOf('\n', end)
      const lineEnd = nextNewline === -1 ? historyContent.length : nextNewline
      const lines = historyContent.substring(lineStart, lineEnd).split('\n')
      let num = 1
      const nextLines = lines.map((l) => {
        const stripped = l.replace(/^(\s*)(?:[-*]|\d+\.)\s+/, '$1')
        return type === 'ul' ? `- ${stripped.trimStart()}` : `${num++}. ${stripped.trimStart()}`
      })
      const replacement = nextLines.join('\n')
      setHistoryContent(historyContent.substring(0, lineStart) + replacement + historyContent.substring(lineEnd))
      setTimeout(() => {
        textarea.focus()
        const pos = lineStart + replacement.length
        textarea.setSelectionRange(pos, pos)
      }, 0)
    }
    if (historyEditorMode === 'preview') {
      setHistoryEditorMode('edit')
      setTimeout(apply, 20)
    } else {
      apply()
    }
  }

  const handleHistoryKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    const textarea = e.currentTarget
    const start = textarea.selectionStart
    if (start !== textarea.selectionEnd) return
    const lineStart = historyContent.lastIndexOf('\n', Math.max(0, start - 1)) + 1
    const currentLine = historyContent.substring(lineStart, start)
    const ulMatch = currentLine.match(/^(\s*)([-*])\s+(.*)$/)
    if (ulMatch) {
      e.preventDefault()
      const [, indent, marker, itemText] = ulMatch
      const insertion = itemText.trim() ? `\n${indent}${marker} ` : ''
      if (!insertion) {
        setHistoryContent(historyContent.substring(0, lineStart) + historyContent.substring(start))
        setTimeout(() => { textarea.focus(); textarea.setSelectionRange(lineStart, lineStart) }, 0)
      } else {
        setHistoryContent(historyContent.substring(0, start) + insertion + historyContent.substring(start))
        setTimeout(() => { textarea.focus(); const p = start + insertion.length; textarea.setSelectionRange(p, p) }, 0)
      }
      return
    }
    const olMatch = currentLine.match(/^(\s*)(\d+)\.\s+(.*)$/)
    if (olMatch) {
      e.preventDefault()
      const [, indent, numStr, itemText] = olMatch
      if (!itemText.trim()) {
        setHistoryContent(historyContent.substring(0, lineStart) + historyContent.substring(start))
        setTimeout(() => { textarea.focus(); textarea.setSelectionRange(lineStart, lineStart) }, 0)
      } else {
        const insertion = `\n${indent}${Number(numStr) + 1}. `
        setHistoryContent(historyContent.substring(0, start) + insertion + historyContent.substring(start))
        setTimeout(() => { textarea.focus(); const p = start + insertion.length; textarea.setSelectionRange(p, p) }, 0)
      }
    }
  }

  const handleSaveHistory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!historyTitle.trim() || !historySummary.trim()) {
      setMessage({ type: 'error', text: 'Title and summary are required for This Day in History.' })
      return
    }
    setSavingHistory(true)
    setMessage(null)
    try {
      const res = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: historyEditId || undefined,
          title: historyTitle,
          slug: historySlug || historyEntryDate,
          entry_date: historyEntryDate,
          year_label: historyYear,
          summary: historySummary,
          content: historyContent,
          image_url: historyImageUrl,
          image_caption: historyImageCaption,
          link_url: historyLinkUrl,
          status: canDirectPublish(profile, 'journal') ? 'published' : 'pending_review',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save history entry')
      setMessage({
        type: 'success',
        text:
          data.entry?.status === 'pending_review'
            ? 'This Day in History entry submitted for editor/admin review.'
            : historyEditId
              ? 'History entry updated!'
              : 'This Day in History published!',
      })
      resetHistoryForm()
      fetchHistory()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSavingHistory(false)
    }
  }

  const handleDeleteHistory = async (id: string) => {
    if (!confirm('Delete this history entry?')) return
    try {
      const res = await fetch(`/api/history?id=${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete history entry')
      if (historyEditId === id) resetHistoryForm()
      fetchHistory()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  useEffect(() => {
    if (activeTab === 'staff') {
      fetchStaff()
    } else if (activeTab === 'history') {
      fetchHistory()
    }
  }, [activeTab])

  // Create staff credentials
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingStaff(true)
    setMessage(null)

    try {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: staffName,
          email: staffEmail,
          password: staffPassword,
          role: staffRole,
          beat: staffBeat,
          desk_track: staffDeskTrack,
          badge_label: staffBadgeLabel,
          can_edit_badge: staffCanEditBadge,
          direct_publish_sections: staffRole === 'sub-editor' ? staffDirectSections : [],
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to grant staff access')

      setMessage({ type: 'success', text: `Access credentials created for ${staffName} (${staffRole.toUpperCase()})!` })
      setStaffName('')
      setStaffEmail('')
      setStaffPassword('')
      setStaffBeat('')
      setStaffRole('writer')
      setStaffDeskTrack('general')
      setStaffBadgeLabel('')
      setStaffCanEditBadge(false)
      setStaffDirectSections([])
      fetchStaff()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSavingStaff(false)
    }
  }

  // Update staff credentials / password
  const handleSaveStaffEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStaffMember) return
    setUpdatingStaff(true)
    setMessage(null)

    try {
      const res = await fetch('/api/staff', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingStaffMember.id,
          password: editPasswordValue || undefined,
          role: editRoleValue,
          desk_track: editDeskTrackValue,
          badge_label: editBadgeLabelValue,
          can_edit_badge: editCanEditBadgeValue,
          direct_publish_sections: editRoleValue === 'sub-editor' ? editDirectSectionsValue : undefined,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update credentials')

      setMessage({ type: 'success', text: `Credentials and role updated for ${editingStaffMember.name}!` })
      setEditingStaffMember(null)
      setEditPasswordValue('')
      fetchStaff()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setUpdatingStaff(false)
    }
  }

  // Revoke staff member access
  const handleDeleteStaff = async (memberId: string, memberName: string) => {
    if (!window.confirm(`Revoke staff access for "${memberName}"? This account will no longer be able to authenticate into the studio.`)) {
      return
    }

    try {
      const res = await fetch(`/api/staff?id=${memberId}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to delete staff member')

      setMessage({ type: 'success', text: `Access revoked for "${memberName}".` })
      fetchStaff()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  // Auto slug generator
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setTitle(val)
    if (!editingId && (!slug || slug === title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''))) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
      )
    }
  }

  const updateContentWithHistory = (next: string) => {
    const trimmed = historyRef.current.slice(0, historyIdxRef.current + 1)
    if (trimmed[trimmed.length - 1] !== next) {
      trimmed.push(next)
      if (trimmed.length > 50) trimmed.shift()
      historyRef.current = trimmed
      historyIdxRef.current = trimmed.length - 1
    }
    setContent(next)
  }

  const handleUndo = () => {
    if (editorMode === 'preview') setEditorMode('edit')
    if (historyIdxRef.current > 0) {
      historyIdxRef.current -= 1
      setContent(historyRef.current[historyIdxRef.current])
    }
  }

  const handleRedo = () => {
    if (editorMode === 'preview') setEditorMode('edit')
    if (historyIdxRef.current < historyRef.current.length - 1) {
      historyIdxRef.current += 1
      setContent(historyRef.current[historyIdxRef.current])
    }
  }

  // Insert markdown shortcut (auto-switches from Preview to Write if needed)
  const insertMarkdown = (before: string, after: string = '') => {
    const apply = () => {
      const textarea = textareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const selectedText = content.substring(start, end)
      const replacement = before + selectedText + after

      const newContent = content.substring(0, start) + replacement + content.substring(end)
      updateContentWithHistory(newContent)

      setTimeout(() => {
        textarea.focus()
        textarea.setSelectionRange(start + before.length, end + before.length)
      }, 0)
    }

    if (editorMode === 'preview') {
      setEditorMode('edit')
      setTimeout(apply, 20)
    } else {
      apply()
    }
  }

  // Parse content into blank-line-separated blocks for inline image attachment controls
  const splitContentBlocks = (text: string) =>
    text
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean)

  const inlineImages = (() => {
    const blocks = splitContentBlocks(content)
    const results: { blockIndex: number; caption: string; url: string; totalBlocks: number }[] = []
    blocks.forEach((block, idx) => {
      const m = block.match(/^!\[(.*?)\]\((.*?)\)$/)
      if (m) {
        results.push({ blockIndex: idx, caption: m[1], url: m[2], totalBlocks: blocks.length })
      }
    })
    return results
  })()

  const handleInlineImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setUploadingInlineImage(true)
    setMessage(null)
    try {
      const { dataUrl } = await compressImageToDataUrlWebP(file, 1200, 900, 0.75)
      const [header, base64] = dataUrl.split(',')
      const mimeMatch = header?.match(/:(.*?);/)
      const mime = mimeMatch ? mimeMatch[1] : 'image/webp'
      const binary = atob(base64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
      const blob = new Blob([bytes], { type: mime })
      const inlineSlug = `${slug || 'inline'}-${Date.now()}`
      const webpFile = new File([blob], `${inlineSlug}.webp`, { type: 'image/webp' })

      const formData = new FormData()
      formData.append('file', webpFile)
      formData.append('folder', 'articles')
      formData.append('slug', inlineSlug)

      const res = await fetch('/api/cdn/upload', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Failed to upload inline image.')
      }

      const mdSnippet = `![Image caption](${data.url})`
      const textarea = textareaRef.current
      if (textarea && editorMode !== 'preview') {
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const before = content.substring(0, start).replace(/\s+$/, '')
        const after = content.substring(end).replace(/^\s+/, '')
        const parts = [before, mdSnippet, after].filter(Boolean)
        const nextContent = parts.join('\n\n')
        updateContentWithHistory(nextContent)
      } else {
        const trimmed = content.trim()
        const nextContent = trimmed ? `${trimmed}\n\n${mdSnippet}` : mdSnippet
        updateContentWithHistory(nextContent)
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Failed to attach in-paragraph image.' })
    } finally {
      setUploadingInlineImage(false)
    }
  }

  const updateInlineImageCaption = (blockIndex: number, nextCaption: string) => {
    const blocks = splitContentBlocks(content)
    const target = blocks[blockIndex]
    if (!target) return
    const m = target.match(/^!\[(.*?)\]\((.*?)\)$/)
    if (!m) return
    const sanitized = nextCaption.replace(/[\[\]\r\n]/g, '')
    blocks[blockIndex] = `![${sanitized}](${m[2]})`
    updateContentWithHistory(blocks.join('\n\n'))
  }

  const moveInlineImageBlock = (blockIndex: number, direction: 'up' | 'down') => {
    const blocks = splitContentBlocks(content)
    const targetIdx = direction === 'up' ? blockIndex - 1 : blockIndex + 1
    if (targetIdx < 0 || targetIdx >= blocks.length) return
    const temp = blocks[targetIdx]
    blocks[targetIdx] = blocks[blockIndex]
    blocks[blockIndex] = temp
    updateContentWithHistory(blocks.join('\n\n'))
  }

  const removeInlineImageBlock = (blockIndex: number) => {
    const blocks = splitContentBlocks(content)
    if (blockIndex < 0 || blockIndex >= blocks.length) return
    blocks.splice(blockIndex, 1)
    updateContentWithHistory(blocks.join('\n\n'))
  }

  // Insert or toggle bullet / numbered list at the line level
  const insertList = (type: 'ul' | 'ol') => {
    const apply = () => {
      const textarea = textareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const lineStart = content.lastIndexOf('\n', Math.max(0, start - 1)) + 1
      const nextNewline = content.indexOf('\n', end)
      const lineEnd = nextNewline === -1 ? content.length : nextNewline

      const block = content.substring(lineStart, lineEnd)
      const lines = block.split('\n')

      const allUnordered = lines.every((l) => !l.trim() || /^\s*[-*]\s+/.test(l))
      const allOrdered = lines.every((l) => !l.trim() || /^\s*\d+\.\s+/.test(l))

      let nextLines: string[]
      if (type === 'ul') {
        if (allUnordered && lines.some((l) => l.trim())) {
          nextLines = lines.map((l) => l.replace(/^(\s*)[-*]\s+/, '$1'))
        } else {
          nextLines = lines.map((l) => {
            const stripped = l.replace(/^(\s*)(?:[-*]|\d+\.)\s+/, '$1')
            return `- ${stripped.trimStart()}`
          })
        }
      } else {
        if (allOrdered && lines.some((l) => l.trim())) {
          nextLines = lines.map((l) => l.replace(/^(\s*)\d+\.\s+/, '$1'))
        } else {
          let num = 1
          nextLines = lines.map((l) => {
            const stripped = l.replace(/^(\s*)(?:[-*]|\d+\.)\s+/, '$1')
            return `${num++}. ${stripped.trimStart()}`
          })
        }
      }

      const replacement = nextLines.join('\n')
      const newContent = content.substring(0, lineStart) + replacement + content.substring(lineEnd)
      updateContentWithHistory(newContent)

      setTimeout(() => {
        textarea.focus()
        const cursorPos = lineStart + replacement.length
        textarea.setSelectionRange(cursorPos, cursorPos)
      }, 0)
    }

    if (editorMode === 'preview') {
      setEditorMode('edit')
      setTimeout(apply, 20)
    } else {
      apply()
    }
  }

  // Continue bullet / numbered lists automatically on Enter
  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    const textarea = e.currentTarget
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    if (start !== end) return

    const lineStart = content.lastIndexOf('\n', Math.max(0, start - 1)) + 1
    const currentLine = content.substring(lineStart, start)

    const ulMatch = currentLine.match(/^(\s*)([-*])\s+(.*)$/)
    if (ulMatch) {
      e.preventDefault()
      const [, indent, marker, itemText] = ulMatch
      if (!itemText.trim()) {
        // Exit list if current item is empty
        const newContent = content.substring(0, lineStart) + content.substring(start)
        updateContentWithHistory(newContent)
        setTimeout(() => {
          textarea.focus()
          textarea.setSelectionRange(lineStart, lineStart)
        }, 0)
      } else {
        const insertion = `\n${indent}${marker} `
        const newContent = content.substring(0, start) + insertion + content.substring(end)
        updateContentWithHistory(newContent)
        setTimeout(() => {
          textarea.focus()
          const nextPos = start + insertion.length
          textarea.setSelectionRange(nextPos, nextPos)
        }, 0)
      }
      return
    }

    const olMatch = currentLine.match(/^(\s*)(\d+)\.\s+(.*)$/)
    if (olMatch) {
      e.preventDefault()
      const [, indent, numStr, itemText] = olMatch
      if (!itemText.trim()) {
        // Exit list if current item is empty
        const newContent = content.substring(0, lineStart) + content.substring(start)
        updateContentWithHistory(newContent)
        setTimeout(() => {
          textarea.focus()
          textarea.setSelectionRange(lineStart, lineStart)
        }, 0)
      } else {
        const insertion = `\n${indent}${Number(numStr) + 1}. `
        const newContent = content.substring(0, start) + insertion + content.substring(end)
        updateContentWithHistory(newContent)
        setTimeout(() => {
          textarea.focus()
          const nextPos = start + insertion.length
          textarea.setSelectionRange(nextPos, nextPos)
        }, 0)
      }
    }
  }

  // Insert markdown link (auto-switches from Preview to Write if needed)
  const insertLink = () => {
    const apply = () => {
      const textarea = textareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const selectedText = content.substring(start, end)

      if (selectedText.trim()) {
        const replacement = `[${selectedText}](https://)`
        const newContent = content.substring(0, start) + replacement + content.substring(end)
        updateContentWithHistory(newContent)
        setTimeout(() => {
          textarea.focus()
          const urlStart = start + selectedText.length + 3
          const urlEnd = urlStart + 8
          textarea.setSelectionRange(urlStart, urlEnd)
        }, 10)
      } else {
        const replacement = `[link text](https://)`
        const newContent = content.substring(0, start) + replacement + content.substring(end)
        updateContentWithHistory(newContent)
        setTimeout(() => {
          textarea.focus()
          textarea.setSelectionRange(start + 1, start + 10)
        }, 10)
      }
    }

    if (editorMode === 'preview') {
      setEditorMode('edit')
      setTimeout(apply, 20)
    } else {
      apply()
    }
  }

  const handleLogout = async () => {
    try {
      localStorage.removeItem('openbrief_cached_profile')
    } catch { }
    try { await supabaseClient.auth.signOut() } catch (_) { }
    await fetch('/api/auth/session', { method: 'DELETE' })
    router.push('/login')
    router.refresh()
  }

  const resetForm = () => {
    setTitle('')
    setSlug('')
    setIsStoryOfTheDay(false)
    setExcerpt('')
    setContent('')
    historyRef.current = ['']
    historyIdxRef.current = 0
    setCoverImageUrl('')
    setCoverImageCaption('')
    setEditingId(null)
    setEditingAuthorId(null)
    setEditingStatus('new')
    savedSnapshotRef.current = JSON.stringify({
      title: '',
      slug: '',
      section,
      isStoryOfTheDay: false,
      excerpt: '',
      content: '',
      coverImageUrl: '',
      coverImageCaption: '',
      readTime: 5,
    })
    setPublishMenuOpen(false)
    setMessage(null)
  }

  const editArticle = async (artId: string) => {
    try {
      const res = await fetch(`/api/articles?id=${artId}`)
      if (!res.ok) throw new Error('Failed to fetch article')
      const data = await res.json()
      const art: ArticleItem = data.docs?.[0] || data
      const nextSection = (art.section as any) === 'editions' ? 'standalone' : art.section
      const nextStory = Boolean(art.is_story_of_the_day)
      const nextExcerpt = art.excerpt || ''
      const loadedContent = art.content || ''
      const nextCover = art.cover_image_url || ''
      const nextCaption = art.cover_image_caption || ''
      const nextRead = art.read_time_minutes || 5

      savedSnapshotRef.current = JSON.stringify({
        title: art.title,
        slug: art.slug,
        section: nextSection,
        isStoryOfTheDay: nextStory,
        excerpt: nextExcerpt,
        content: loadedContent,
        coverImageUrl: nextCover,
        coverImageCaption: nextCaption,
        readTime: nextRead,
      })

      setTitle(art.title)
      setSlug(art.slug)
      setSection(nextSection)
      setIsStoryOfTheDay(nextStory)
      setExcerpt(nextExcerpt)
      setContent(loadedContent)
      historyRef.current = [loadedContent]
      historyIdxRef.current = 0
      setCoverImageUrl(nextCover)
      setCoverImageCaption(nextCaption)
      setReadTime(nextRead)
      setEditingId(art.id)
      setEditingAuthorId(art.author_id || null)
      setEditingStatus(art.status === 'draft' ? 'draft' : art.status === 'pending_review' ? 'pending_review' : 'published')
      setPublishMenuOpen(false)
      setActiveTab('editor')
      setMessage(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      console.error('Failed to load article for editing:', err)
    }
  }

  // Delete an article
  const handleDeleteArticle = async (id: string, artTitle: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${artTitle}"? This cannot be undone.`)) {
      return
    }

    setDeleting(true)
    setMessage(null)

    try {
      const res = await fetch(`/api/articles?id=${id}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to delete article')
      }

      setMessage({ type: 'success', text: `Article "${artTitle}" has been permanently deleted.` })
      if (editingId === id) resetForm()
      fetchArchive()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setDeleting(false)
    }
  }

  // Save profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
    setMessage(null)

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileName,
          bio: profileBio,
          beat: profileBeat,
          avatar_url: profileAvatarUrl,
          badge_label:
            profile?.can_edit_badge || profile?.role === 'editor' ? profileBadgeLabel : undefined,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to update profile')
      }

      const data = await res.json()
      setProfile(data.profile)
      setMessage({ type: 'success', text: 'Your profile has been updated successfully.' })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSavingProfile(false)
    }
  }

  // Submit / Publish Article or Save Draft
  const publishArticle = async (targetStatus: 'published' | 'draft' | 'pending_review' = 'published') => {
    const canPublishSec = canDirectPublish(profile, section)
    const effectiveStatus =
      !canPublishSec && targetStatus === 'published' ? 'pending_review' : targetStatus
    if (!title.trim() || !content.trim()) {
      setMessage({
        type: 'error',
        text: effectiveStatus === 'draft'
          ? 'Headline and article body are required before saving a draft.'
          : 'Headline and article body are required before submitting.',
      })
      return
    }
    if (effectiveStatus === 'draft') {
      setSavingDraft(true)
    } else {
      setPublishing(true)
    }
    setMessage(null)

    try {
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId || undefined,
          title,
          slug,
          section,
          status: effectiveStatus,
          is_story_of_the_day: effectiveStatus === 'published' ? isStoryOfTheDay : false,
          excerpt,
          content,
          cover_image_url: coverImageUrl,
          cover_image_caption: coverImageCaption,
          read_time_minutes: Number(readTime),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save article')
      }

      const savedStatus = data.article?.status || effectiveStatus
      if (data.article?.id) setEditingId(data.article.id)
      savedSnapshotRef.current = getCurrentSnapshot()

      if (savedStatus === 'draft') {
        setEditingStatus('draft')
        setMessage({
          type: 'success',
          text: `Draft "${title}" saved.`,
        })
        fetchDrafts()
      } else if (savedStatus === 'pending_review') {
        setEditingStatus('pending_review')
        setMessage({
          type: 'success',
          text: `"${title}" submitted for editor/admin review. It will go live once approved.`,
        })
        fetchDrafts()
      } else {
        setEditingStatus('published')
        setMessage({
          type: 'success',
          text: `Article "${title}" published live!`,
          link: `https://theopenbrief.app/articles/${slug}`,
        })
        fetchArchive()
        fetchDrafts()
      }
      setPublishMenuOpen(false)
    } catch (err: any) {
      setMessage({ type: 'error', text: `Save error: ${err.message}` })
    } finally {
      setPublishing(false)
      setSavingDraft(false)
    }
  }

  const handlePurgeSiteCache = async () => {
    setPurgingCache(true)
    setMessage(null)
    try {
      const res = await fetch('/api/revalidate-site', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to purge live cache')
      setMessage({ type: 'success', text: 'Live site cache cleared across homepage, sections, and articles.' })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setPurgingCache(false)
    }
  }

  const handleToggleStoryOfTheDay = async (artId: string, currentlySelected: boolean) => {
    try {
      const res = await fetch('/api/articles', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: artId, is_story_of_the_day: !currentlySelected }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to update Story of the Day')
      }
      setMessage({
        type: 'success',
        text: !currentlySelected
          ? 'Pinned as Story of the Day on the front page.'
          : 'Unpinned Story of the Day. Front page defaults to the latest article.',
      })
      fetchArchive()
    } catch (err: any) {
      alert(`Error: ${err.message}`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await publishArticle()
  }

  const filteredArticles = archiveFilter === 'all'
    ? articles
    : articles.filter((a) => a.section === archiveFilter)

  const canEditCurrent =
    !editingId ||
    profile?.role === 'editor' ||
    editingAuthorId === profile?.id

  const isStaffManager = profile?.role === 'editor'
  const isReviewer = profile?.role === 'editor' || profile?.role === 'sub-editor'
  const canPublishCurrentSection = canDirectPublish(profile, section)
  const canPublishHistory = canDirectPublish(profile, 'journal')

  const sidebarRef = useRef<HTMLElement>(null)
  const mobileNavRef = useRef<HTMLElement>(null)
  const [sidebarIndicator, setSidebarIndicator] = useState<{ top: number; left: number; width: number; height: number; visible: boolean }>({
    top: 0,
    left: 0,
    width: 0,
    height: 0,
    visible: false,
  })
  const [mobileIndicator, setMobileIndicator] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  })

  useEffect(() => {
    const updateIndicators = () => {
      if (sidebarRef.current) {
        const activeBtn = sidebarRef.current.querySelector(`[data-tab="${activeTab}"]`) as HTMLElement | null
        if (activeBtn) {
          const parentRect = sidebarRef.current.getBoundingClientRect()
          const btnRect = activeBtn.getBoundingClientRect()
          setSidebarIndicator({
            top: btnRect.top - parentRect.top,
            left: btnRect.left - parentRect.left,
            width: btnRect.width,
            height: btnRect.height,
            visible: true,
          })
        }
      }
      if (mobileNavRef.current) {
        const activeBtn = mobileNavRef.current.querySelector(`[data-tab="${activeTab}"]`) as HTMLElement | null
        if (activeBtn) {
          setMobileIndicator({
            left: activeBtn.offsetLeft,
            width: activeBtn.offsetWidth,
            visible: true,
          })
        } else {
          setMobileIndicator((prev) => ({ ...prev, visible: false }))
        }
      }
    }

    const frame = requestAnimationFrame(updateIndicators)
    const timer = setTimeout(updateIndicators, 230)
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && sidebarRef.current
        ? new ResizeObserver(() => updateIndicators())
        : null
    if (resizeObserver && sidebarRef.current) {
      resizeObserver.observe(sidebarRef.current)
    }
    window.addEventListener('resize', updateIndicators)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      resizeObserver?.disconnect()
      window.removeEventListener('resize', updateIndicators)
    }
  }, [activeTab, sidebarOpen, isStaffManager, articles.length, drafts.length])

  return (
    <div className="min-h-screen bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 flex flex-col font-sans pb-20 sm:pb-0 transition-colors">
      {/* ── Hierarchy: Full-Height Sidebar -> Sticky Header -> Body ── */}
      {/* Desktop Full-Height Collapsible Vertical Left Sidebar */}
      <aside
        ref={sidebarRef}
        onTransitionEnd={(e) => {
          if (e.target === sidebarRef.current && e.propertyName === 'width') {
            const activeBtn = sidebarRef.current?.querySelector(`[data-tab="${activeTab}"]`) as HTMLElement | null
            if (activeBtn && sidebarRef.current) {
              const parentRect = sidebarRef.current.getBoundingClientRect()
              const btnRect = activeBtn.getBoundingClientRect()
              setSidebarIndicator({
                top: btnRect.top - parentRect.top,
                left: btnRect.left - parentRect.left,
                width: btnRect.width,
                height: btnRect.height,
                visible: true,
              })
            }
          }
        }}
        className={`hidden sm:flex select-none fixed left-0 top-0 bottom-0 z-30 flex-col justify-between bg-[#F4F6FA] dark:bg-[#141414] border-r border-neutral-200 dark:border-neutral-800 transition-[width,padding] duration-200 ${sidebarOpen ? 'w-56 p-3' : 'w-16 p-2'
          }`}
      >
        {/* Sliding Floating Pill Indicator */}
        {sidebarIndicator.visible && (
          <div
            aria-hidden="true"
            style={{
              transform: `translate3d(${sidebarIndicator.left}px, ${sidebarIndicator.top}px, 0)`,
              width: `${sidebarIndicator.width}px`,
              height: `${sidebarIndicator.height}px`,
            }}
            className="pointer-events-none absolute left-0 top-0 z-0 rounded-full bg-[#E6EBF6] dark:bg-blue-500/20 ring-1 ring-[#003A9F]/20 dark:ring-blue-400/30 transition-[transform,width,height] duration-200 ease-out"
          />
        )}

        {/* Top of Sidebar: Menu Toggle + Vertical Navigation */}
        <div className="space-y-3 relative z-10">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Collapse menu' : 'Expand menu'}
            className={`${sidebarOpen ? 'w-full gap-3 px-3.5 justify-start' : 'w-10 h-10 mx-auto justify-center'} py-2 rounded-full text-xs font-semibold text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors flex items-center`}
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
            {sidebarOpen && <span>Menu</span>}
          </button>

          <nav className="space-y-2">
            <button
              type="button"
              data-tab="editor"
              onClick={() => setActiveTab('editor')}
              title="Writing Desk"
              className={`${sidebarOpen ? 'w-full px-3.5 justify-start gap-3' : 'w-10 h-10 mx-auto justify-center'} py-2 rounded-full text-xs font-medium transition-colors flex items-center ${activeTab === 'editor'
                ? 'text-[#003A9F] dark:text-blue-400 font-semibold'
                : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                }`}
            >
              <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
              </svg>
              {sidebarOpen && <span>Writing Desk</span>}
            </button>

            <button
              type="button"
              data-tab="archive"
              onClick={() => { setActiveTab('archive'); fetchArchive() }}
              title={`Articles (${articles.length})`}
              className={`relative ${sidebarOpen ? 'w-full px-3.5 justify-start gap-3' : 'w-10 h-10 mx-auto justify-center'} py-2 rounded-full text-xs font-medium transition-colors flex items-center ${activeTab === 'archive'
                ? 'text-[#003A9F] dark:text-blue-400 font-semibold'
                : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                }`}
            >
              <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
              </svg>
              {sidebarOpen ? (
                <span className="flex items-center gap-2">
                  <span>Articles</span>
                  <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-semibold ${activeTab === 'archive' ? 'bg-[#003A9F] text-white dark:bg-blue-500' : 'bg-white dark:bg-neutral-800 text-[#003A9F] dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700'}`}>
                    {articles.length}
                  </span>
                </span>
              ) : (
                articles.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center bg-[#003A9F] dark:bg-blue-500 text-white">
                    {articles.length}
                  </span>
                )
              )}
            </button>

            {isStaffManager && (
              <button
                type="button"
                data-tab="staff"
                onClick={() => { setActiveTab('staff'); fetchStaff() }}
                title="Staff & Access"
                className={`${sidebarOpen ? 'w-full px-3.5 justify-start gap-3' : 'w-10 h-10 mx-auto justify-center'} py-2 rounded-full text-xs font-medium transition-colors flex items-center ${activeTab === 'staff'
                  ? 'text-[#003A9F] dark:text-blue-400 font-semibold'
                  : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                  }`}
              >
                <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                </svg>
                {sidebarOpen && <span>Staff &amp; Access</span>}
              </button>
            )}

            <button
              type="button"
              data-tab="drafts"
              onClick={() => { setActiveTab('drafts'); fetchDrafts() }}
              title={`Drafts (${drafts.length})`}
              className={`relative ${sidebarOpen ? 'w-full px-3.5 justify-start gap-3' : 'w-10 h-10 mx-auto justify-center'} py-2 rounded-full text-xs font-medium transition-colors flex items-center ${activeTab === 'drafts'
                ? 'text-[#003A9F] dark:text-blue-400 font-semibold'
                : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                }`}
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              {sidebarOpen ? (
                <span className="flex items-center gap-2">
                  <span>Drafts</span>
                  <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-semibold ${activeTab === 'drafts' ? 'bg-[#003A9F] text-white dark:bg-blue-500' : 'bg-white dark:bg-neutral-800 text-[#003A9F] dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700'}`}>
                    {drafts.length}
                  </span>
                </span>
              ) : (
                drafts.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center bg-[#003A9F] dark:bg-blue-500 text-white">
                    {drafts.length}
                  </span>
                )
              )}
            </button>

            <button
              type="button"
              data-tab="history"
              onClick={() => { setActiveTab('history'); fetchHistory() }}
              title="This Day in History"
              className={`${sidebarOpen ? 'w-full px-3.5 justify-start gap-3' : 'w-10 h-10 mx-auto justify-center'} py-2 rounded-full text-xs font-medium transition-colors flex items-center ${activeTab === 'history'
                ? 'text-[#003A9F] dark:text-blue-400 font-semibold'
                : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                }`}
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              {sidebarOpen && <span>Day in History</span>}
            </button>
          </nav>
        </div>

        {/* Bottom of Sidebar: Profile Photo (Settings) + Sign Out */}
        <div className="space-y-2 pt-3 border-t border-neutral-200 dark:border-neutral-800 relative z-10">
          <button
            type="button"
            data-tab="profile"
            onClick={() => setActiveTab('profile')}
            title="Profile & Settings"
            className={`${sidebarOpen ? 'w-full px-3.5 justify-start gap-3' : 'w-10 h-10 mx-auto justify-center'} py-1.5 rounded-full text-xs font-medium transition-colors flex items-center ${activeTab === 'profile'
              ? 'text-[#003A9F] dark:text-blue-400 font-semibold'
              : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
              }`}
          >
            <div className={`w-7 h-7 rounded-full overflow-hidden border shrink-0 flex items-center justify-center ${activeTab === 'profile' ? 'border-[#003A9F]/40 dark:border-blue-400/50 bg-white dark:bg-neutral-800' : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800'}`}>
              {profileAvatarUrl ? (
                <img src={profileAvatarUrl} alt={profile?.name || 'Profile'} className="w-full h-full object-cover" />
              ) : (
                <span className="text-[10px] font-bold text-[#003A9F] dark:text-blue-300">
                  {(profile?.name || 'A').slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            {sidebarOpen && <span className="truncate">{profile?.name || 'Settings'}</span>}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className={`${sidebarOpen ? 'w-full px-3.5 justify-start gap-3' : 'w-10 h-10 mx-auto justify-center'} py-2 rounded-full text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-all flex items-center`}
          >
            <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
            </svg>
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column (to the right of Sidebar) */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${sidebarOpen ? 'sm:pl-56' : 'sm:pl-16'}`}>
        {/* Sticky Header (Toolbar + Publish on Editor, Brand Logo elsewhere) */}
        <header className="sticky top-0 z-20 h-13 sm:h-14 bg-white/95 dark:bg-[#181818]/95 backdrop-blur-xs border-b border-neutral-200 dark:border-neutral-800 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
          {activeTab === 'editor' ? (
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <div className="flex flex-nowrap items-center gap-0.5 sm:gap-1 text-xs min-w-0 flex-1 overflow-x-auto no-scrollbar py-0.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 shrink-0 transition-colors"
                  title="Undo"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 14 4 9 9 4" />
                    <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 shrink-0 transition-colors"
                  title="Redo"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 14 20 9 15 4" />
                    <path d="M4 20v-7a4 4 0 0 1 4-4h12" />
                  </svg>
                </button>

                <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

                <button
                  type="button"
                  onClick={() => insertMarkdown('## ')}
                  className="px-1.5 h-7 flex items-center justify-center font-bold text-[11px] rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Heading 2"
                >
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('### ')}
                  className="px-1.5 h-7 flex items-center justify-center font-bold text-[11px] rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Heading 3"
                >
                  H3
                </button>

                <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

                <button
                  type="button"
                  onClick={() => insertMarkdown('**', '**')}
                  className="w-7 h-7 flex items-center justify-center font-extrabold rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Bold"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('*', '*')}
                  className="w-7 h-7 flex items-center justify-center italic font-serif rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Italic"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('~~', '~~')}
                  className="w-7 h-7 flex items-center justify-center line-through font-medium rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Strikethrough"
                >
                  S
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('```\n', '\n```')}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Code Block"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="16 18 22 12 16 6" />
                    <polyline points="8 6 2 12 8 18" />
                  </svg>
                </button>

                <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

                <button
                  type="button"
                  onClick={insertLink}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Insert Link"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('> ')}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Blockquote"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => insertList('ul')}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Bullet List"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="8" y1="6" x2="21" y2="6" />
                    <line x1="8" y1="12" x2="21" y2="12" />
                    <line x1="8" y1="18" x2="21" y2="18" />
                    <line x1="3" y1="6" x2="3.01" y2="6" />
                    <line x1="3" y1="12" x2="3.01" y2="12" />
                    <line x1="3" y1="18" x2="3.01" y2="18" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => insertList('ol')}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors font-mono text-[11px] font-bold"
                  title="Numbered List"
                >
                  1.
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('\n\n---\n\n')}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors"
                  title="Divider"
                >
                  —
                </button>
                <span className="h-4 w-px bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />
                <input
                  ref={inlineImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleInlineImageSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => inlineImageInputRef.current?.click()}
                  disabled={uploadingInlineImage}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 transition-colors disabled:opacity-50"
                  title="Insert In-Paragraph Image"
                  aria-label="Insert In-Paragraph Image"
                >
                  {uploadingInlineImage ? (
                    <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
                      <path d="M21 12a9 9 0 0 0-9-9" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                  )}
                </button>
              </div>

              <div className="hidden md:flex items-center gap-1 bg-[#E6EBF6]/60 dark:bg-neutral-800 p-0.5 rounded-lg text-[11px] font-sans border border-[#D3D5D7] dark:border-neutral-700 shrink-0 ml-2">
                <button
                  type="button"
                  onClick={() => setEditorMode('edit')}
                  className={`px-2.5 py-1 rounded-md ${editorMode === 'edit' ? 'bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] shadow-xs font-semibold' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode('split')}
                  className={`px-2.5 py-1 rounded-md ${editorMode === 'split' ? 'bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] shadow-xs font-semibold' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  Split
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode('preview')}
                  className={`px-2.5 py-1 rounded-md ${editorMode === 'preview' ? 'bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] shadow-xs font-semibold' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  Preview
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 shrink-0">
              <img src="/favicon.png" alt="TheOpenBrief" className="w-7 h-7 rounded object-contain shadow-xs" />
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base tracking-tight text-neutral-900 dark:text-white">Author Studio</span>
              </div>
            </div>
          )}

          {/* Right Header: Split Publish/Update Half-Button (Editor) + Theme Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            {activeTab === 'editor' && (
              <div className="hidden sm:block relative" ref={publishMenuRef}>
                <div className="inline-flex items-stretch h-9 rounded-lg overflow-hidden shadow-xs border border-[#262522] dark:border-[#EDE9DF]">
                  <button
                    type="button"
                    onClick={() => publishArticle('published')}
                    disabled={publishing || savingDraft || !canEditCurrent}
                    className="px-4 bg-[#262522] hover:bg-[#383632] dark:bg-[#EDE9DF] dark:hover:bg-[#E0DBD0] text-[#FAF7F2] dark:text-[#1E1D1B] font-semibold text-xs transition-colors disabled:opacity-50"
                  >
                    {publishing
                      ? !canPublishCurrentSection
                        ? 'Submitting...'
                        : 'Publishing...'
                      : savingDraft
                        ? 'Saving...'
                        : !canPublishCurrentSection
                          ? 'Submit for Review'
                          : editingId
                            ? 'Update'
                            : 'Publish'}
                  </button>
                  <div className="w-px bg-white/25 dark:bg-neutral-900/20" />
                  <button
                    type="button"
                    onClick={() => setPublishMenuOpen((v) => !v)}
                    disabled={publishing || savingDraft || !canEditCurrent}
                    title="More publishing actions"
                    aria-label="More publishing actions"
                    className="px-2.5 bg-[#262522] hover:bg-[#383632] dark:bg-[#EDE9DF] dark:hover:bg-[#E0DBD0] text-[#FAF7F2] dark:text-[#1E1D1B] transition-colors disabled:opacity-50 flex items-center justify-center"
                  >
                    <svg className={`w-3.5 h-3.5 transition-transform ${publishMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor">
                      <path d="M7 10l5 5 5-5z" />
                    </svg>
                  </button>
                </div>

                {publishMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-[#181818] border border-[#D3D5D7] dark:border-neutral-700 rounded-xl shadow-lg py-1.5 z-40 text-xs font-sans">
                    <button
                      type="button"
                      onClick={() => publishArticle('draft')}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#E6EBF6]/60 dark:hover:bg-neutral-800 text-slate-800 dark:text-slate-100 font-medium flex items-center justify-between"
                    >
                      <span>Save Draft</span>
                      <span className="text-[10px] text-[#003A9F] dark:text-blue-400 font-semibold">Private</span>
                    </button>

                    {editingId && (
                      <>
                        <button
                          type="button"
                          onClick={resetForm}
                          className="w-full text-left px-3.5 py-2 hover:bg-[#E6EBF6]/60 dark:hover:bg-neutral-800 text-slate-700 dark:text-slate-200 font-medium"
                        >
                          Clear &amp; Start New
                        </button>
                        {canEditCurrent && (
                          <>
                            <div className="my-1 border-t border-slate-100 dark:border-neutral-800" />
                            <button
                              type="button"
                              disabled={deleting}
                              onClick={() => handleDeleteArticle(editingId, title)}
                              className="w-full text-left px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 font-semibold"
                            >
                              {deleting ? 'Deleting...' : 'Delete Article'}
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Theme Toggle (Main Web App Circular Wave) */}
            <ThemeToggle />
          </div>
        </header>

        {/* ── Main Tab Views (Full Desktop Width) ── */}
        <div className="flex-1 min-w-0 w-full p-3 sm:p-5 lg:p-6">
          {message && (
            <div
              className={`mb-4 sm:mb-6 p-3.5 sm:p-4 rounded-xl text-xs sm:text-sm font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-2 border ${message.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-900/60'
                : 'bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 border-red-200 dark:border-red-900/60'
                }`}
            >
              <span>{message.text}</span>
              <div className="flex items-center gap-3 shrink-0">
                {message.link && (
                  <a
                    href={message.link}
                    target="_blank"
                    rel="noreferrer"
                    className="font-sans text-xs underline font-semibold text-emerald-800 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-emerald-100"
                  >
                    View Live Article ↗
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setMessage(null)}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-md opacity-70 hover:opacity-100 transition-opacity"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* ── TAB 1: Writing Desk ── */}
          {activeTab === 'editor' && (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
              {/* Primary Writing Area (9 cols) */}
              <div className="lg:col-span-9 bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-xs space-y-3.5 sm:space-y-4">
                {/* Traffic-Light Article Status Box (Green Shield Check / Red Warning / Yellow Info) */}
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center">
                    {editingStatus === 'published' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          <polyline points="9 12 11 14 15 10" />
                        </svg>
                        <span>Published</span>
                      </span>
                    ) : editingStatus === 'pending_review' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-[#003A9F] dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span>Pending Review</span>
                      </span>
                    ) : editingStatus === 'draft' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="16" x2="12" y2="12" />
                          <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                        <span>Draft Saved</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-red-50 dark:bg-red-950/50 text-[#D60B19] dark:text-red-300 border border-red-200 dark:border-red-800">
                        <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                          <line x1="12" y1="9" x2="12" y2="13" />
                          <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                        <span>Editing</span>
                      </span>
                    )}
                  </div>
                  {(() => {
                    const words = content.trim() ? content.trim().split(/\s+/).length : 0
                    const mins = Math.max(1, Math.ceil(words / 200))
                    return (
                      <span className="text-[11px] font-sans text-neutral-400 dark:text-neutral-500 tabular-nums">
                        {words} {words === 1 ? 'word' : 'words'} • {mins} min read
                      </span>
                    )
                  })()}
                </div>

                {/* Publication Pillar Selector (Horizontal scroll on mobile, 5-col grid on sm+) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-sans uppercase tracking-widest text-neutral-400 font-semibold">
                      Section
                    </label>
                  </div>
                  <div className="flex sm:grid sm:grid-cols-5 gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 snap-x">
                    {[
                      {
                        id: 'journal',
                        label: 'OpenBrief Plus',
                        desc: 'Economics & History',
                        icon: (
                          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                            <path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.2 20.4 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z" />
                          </svg>
                        ),
                      },
                      {
                        id: 'explainers',
                        label: 'TOB Explainers',
                        desc: 'Visual Deep Dives',
                        icon: (
                          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                            <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                          </svg>
                        ),
                      },
                      {
                        id: 'tech',
                        label: 'TechnoBrief',
                        desc: 'Engineering Bites',
                        icon: (
                          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                            <path d="M7 16l-4-4 4-4 1.41 1.41L5.83 12l2.58 2.59L7 16zm10 0l-1.41-1.41L18.17 12l-2.58-2.59L17 8l4 4-4 4zM10.84 18l3-12h1.32l-3 12h-1.32z" />
                          </svg>
                        ),
                      },
                      {
                        id: 'cinebrief',
                        label: 'CinēBrief',
                        desc: 'Cinema & Arts',
                        icon: (
                          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                            <path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z" />
                          </svg>
                        ),
                      },
                      {
                        id: 'standalone',
                        label: 'General',
                        desc: 'Standalone Articles',
                        icon: (
                          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
                          </svg>
                        ),
                      },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSection(p.id as any)}
                        className={`text-left p-2.5 sm:p-3 rounded-xl border transition-all shrink-0 min-w-[132px] sm:min-w-0 snap-start ${section === p.id
                          ? 'border-[#262522] bg-[#262522] dark:border-[#EDE9DF] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] shadow-xs'
                          : 'border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 text-slate-700 dark:text-slate-200 hover:border-slate-400'
                          }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="shrink-0">{p.icon}</span>
                          <span className="font-semibold text-xs truncate">{p.label}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Title Input */}
                <div>
                  <input
                    type="text"
                    value={title}
                    onChange={handleTitleChange}
                    required
                    placeholder="Article Headline..."
                    className="w-full text-xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white placeholder:text-neutral-300 dark:placeholder:text-neutral-600 border-none outline-none focus:ring-0 p-0 leading-tight bg-transparent tracking-tight"
                  />
                </div>

                {/* Standfirst / Subtitle Input */}
                <div>
                  <textarea
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    rows={2}
                    placeholder="Standfirst / Excerpt:A sharp 2-3 sentence overview..."
                    className="w-full text-sm sm:text-lg text-slate-600 dark:text-slate-300 placeholder:text-slate-300 dark:placeholder:text-slate-600 border-none outline-none focus:ring-0 p-0 bg-transparent resize-none leading-relaxed"
                  />
                </div>

                {/* Main Body Canvas */}
                {editorMode === 'edit' && (
                  <textarea
                    ref={textareaRef}
                    value={content}
                    onChange={(e) => updateContentWithHistory(e.target.value)}
                    onKeyDown={handleEditorKeyDown}
                    required
                    rows={18}
                    placeholder="Write your article or technical breakdown here in clean Markdown..."
                    className="w-full text-[15px] sm:text-base font-sans text-slate-800 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 border-t border-slate-100 dark:border-neutral-800 pt-4 outline-none focus:ring-0 p-0 resize-y leading-relaxed bg-transparent min-h-[340px] sm:min-h-[460px]"
                  />
                )}

                {editorMode === 'split' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-h-[460px]">
                    <textarea
                      ref={textareaRef}
                      value={content}
                      onChange={(e) => updateContentWithHistory(e.target.value)}
                      onKeyDown={handleEditorKeyDown}
                      required
                      rows={20}
                      placeholder="Markdown draft..."
                      className="w-full text-sm font-sans text-slate-800 dark:text-slate-100 bg-transparent border border-slate-200 dark:border-neutral-700 rounded-lg p-3 resize-none outline-none focus:ring-1 focus:ring-slate-900"
                    />
                    <div className="border border-slate-200 dark:border-neutral-700 rounded-lg p-4 bg-slate-50/50 dark:bg-neutral-900/50 overflow-y-auto max-h-[500px] text-sm leading-relaxed space-y-4">
                      <MarkdownViewer content={content} />
                    </div>
                  </div>
                )}

                {editorMode === 'preview' && (
                  <div className="p-4 sm:p-6 bg-slate-50/50 dark:bg-neutral-900/50 rounded-xl border border-slate-200 dark:border-neutral-700 min-h-[320px]">
                    <h1 className="text-2xl sm:text-3xl font-extrabold mb-3 tracking-tight text-slate-900 dark:text-white">
                      {title || 'Untitled'}
                    </h1>
                    {excerpt && <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mb-5 leading-relaxed">{excerpt}</p>}
                    <MarkdownViewer content={content} />
                  </div>
                )}

                {/* Email-Attachment Style In-Paragraph Image Controls (Move Up/Down + Independent Caption) */}
                {inlineImages.length > 0 && (
                  <div className="border border-slate-200 dark:border-neutral-700 rounded-xl bg-slate-50/70 dark:bg-neutral-900/60 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-sans font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Attached In-Paragraph Images ({inlineImages.length})
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 hidden sm:inline">
                        Move between paragraphs &amp; edit independent captions
                      </span>
                    </div>
                    <div className="space-y-2">
                      {inlineImages.map((img) => (
                        <div
                          key={`${img.blockIndex}-${img.url}`}
                          className="flex flex-col sm:flex-row sm:items-center gap-2.5 p-2.5 rounded-lg bg-white dark:bg-[#181818] border border-slate-200 dark:border-neutral-700"
                        >
                          <div className="flex items-center gap-2.5 shrink-0">
                            <img
                              src={img.url}
                              alt={img.caption || 'Inline image'}
                              className="w-16 h-12 rounded-md object-cover border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800 shrink-0"
                            />
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 text-slate-500 dark:text-slate-400 shrink-0 sm:hidden">
                              Block {img.blockIndex + 1}/{img.totalBlocks}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <input
                              type="text"
                              value={img.caption}
                              onChange={(e) => updateInlineImageCaption(img.blockIndex, e.target.value)}
                              placeholder="Independent image caption..."
                              aria-label="In-paragraph image caption"
                              className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-slate-500"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-1.5 shrink-0">
                            <span className="hidden sm:inline text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 text-slate-500 dark:text-slate-400 mr-1">
                              Block {img.blockIndex + 1}/{img.totalBlocks}
                            </span>
                            <button
                              type="button"
                              onClick={() => moveInlineImageBlock(img.blockIndex, 'up')}
                              disabled={img.blockIndex === 0}
                              title="Move Up"
                              aria-label="Move image up"
                              className="w-7 h-7 rounded-md border border-slate-200 dark:border-neutral-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 disabled:opacity-35 transition-colors"
                            >
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="18 15 12 9 6 15" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => moveInlineImageBlock(img.blockIndex, 'down')}
                              disabled={img.blockIndex === img.totalBlocks - 1}
                              title="Move Down"
                              aria-label="Move image down"
                              className="w-7 h-7 rounded-md border border-slate-200 dark:border-neutral-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 disabled:opacity-35 transition-colors"
                            >
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="6 9 12 15 18 9" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeInlineImageBlock(img.blockIndex)}
                              title="Remove Image"
                              aria-label="Remove inline image"
                              className="w-7 h-7 rounded-md border border-red-200 dark:border-red-900/50 flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                            >
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sidebar Controls (3 cols): Unified Media & Metadata */}
              <div className="lg:col-span-3 space-y-4 sm:space-y-5">
                {/* Unified Media & Metadata Card */}
                <div className="bg-white dark:bg-[#181818] border border-[#D3D5D7] dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                  <button
                    type="button"
                    onClick={() => setMobileCoverOpen((v) => !v)}
                    className="w-full flex items-center justify-between text-left lg:pointer-events-none"
                  >
                    <span className="text-xs font-sans uppercase tracking-widest text-[#003A9F] dark:text-slate-400 font-bold">
                      Media &amp; Metadata
                    </span>
                    <span className="text-xs font-sans text-slate-400 lg:hidden">
                      {mobileCoverOpen ? 'Hide −' : 'Show +'}
                    </span>
                  </button>

                  {mobileCoverOpen && (
                    <div className="space-y-4 pt-1">
                      <WebPUploader
                        coverImageUrl={coverImageUrl}
                        onUploadComplete={(url) => setCoverImageUrl(url)}
                        onRemove={() => setCoverImageUrl('')}
                        folder="articles"
                        slug={slug || title || 'article'}
                      />

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Cover Image Caption (Optional)
                        </label>
                        <input
                          type="text"
                          value={coverImageCaption}
                          onChange={(e) => setCoverImageCaption(e.target.value)}
                          placeholder="e.g. Photo courtesy of Warner Bros."
                          className="w-full px-3 py-2 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#003A9F] dark:focus:ring-neutral-500"
                        />
                      </div>

                      {/* Story of the Day Toggle (moved into Media & Metadata) */}
                      <div className="p-2.5 bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200 dark:border-neutral-800 rounded-xl flex items-center justify-between gap-3">
                        <span className="text-xs font-sans font-semibold text-neutral-800 dark:text-neutral-200">
                          Story of the Day
                        </span>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={isStoryOfTheDay}
                            onChange={(e) => setIsStoryOfTheDay(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-neutral-300 dark:bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#003A9F] dark:peer-checked:bg-blue-500"></div>
                        </label>
                      </div>

                      <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                        <button
                          type="button"
                          onClick={() => setShowSlugMeta((v) => !v)}
                          className="w-full flex items-center justify-between text-xs font-semibold text-[#003A9F] dark:text-[#009FAF] hover:underline py-1"
                        >
                          <span>{showSlugMeta ? '− Hide URL Slug & Read Time' : '+ URL Slug & Read Time'}</span>
                        </button>

                        {showSlugMeta && (
                          <div className="mt-3 space-y-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                URL Slug
                              </label>
                              <input
                                type="text"
                                value={slug}
                                onChange={(e) => setSlug(e.target.value)}
                                required
                                placeholder="article-slug"
                                className="w-full px-3 py-2 text-xs font-sans bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#003A9F] dark:focus:ring-neutral-500"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                Read (min)
                              </label>
                              <input
                                type="number"
                                value={readTime}
                                onChange={(e) => setReadTime(Number(e.target.value))}
                                min={1}
                                className="w-full px-3 py-2 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#003A9F] dark:focus:ring-neutral-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Mobile Delete Action when editing an existing post */}
                {editingId && canEditCurrent && (
                  <div className="lg:hidden">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => handleDeleteArticle(editingId, title)}
                      className="w-full py-2.5 text-xs font-sans text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                      {deleting ? 'Deleting...' : 'Delete This Article'}
                    </button>
                  </div>
                )}
              </div>
            </form>
          )}

          {/* ── TAB 2: Articles Archive ── */}
          {activeTab === 'archive' && (
            <div className="bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-xs space-y-3 sm:space-y-4">
              <div className="pb-2.5 sm:pb-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3">
                <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white tracking-tight">Published Articles</h2>
                <span className="text-xs font-sans text-neutral-400">{filteredArticles.length} total</span>
              </div>

              {/* Filter Strip */}
              <div className="flex items-center gap-1.5 text-xs font-sans overflow-x-auto no-scrollbar">
                {(['all', 'journal', 'explainers', 'tech', 'cinebrief', 'standalone'] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setArchiveFilter(sec)}
                    className={`px-2.5 py-1 rounded-lg border capitalize shrink-0 transition-colors ${archiveFilter === sec
                      ? 'bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] border-[#262522] dark:border-[#EDE9DF] font-semibold'
                      : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-500'
                      }`}
                  >
                    {sec === 'standalone' ? 'General' : sec}
                  </button>
                ))}
              </div>

              {loadingArticles ? (
                <div className="py-10 text-center text-sm font-sans text-neutral-400">
                  Loading published articles...
                </div>
              ) : filteredArticles.length === 0 ? (
                <div className="py-10 text-center text-sm text-neutral-500 dark:text-neutral-400 space-y-3">
                  <p>No articles found in this section.</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('editor')}
                    className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-lg text-xs font-sans font-semibold hover:bg-black dark:hover:bg-neutral-200"
                  >
                    Draft First Article →
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {filteredArticles.map((art) => {
                    const canManage =
                      profile?.role === 'editor' ||
                      art.author_id === profile?.id

                    return (
                      <div
                        key={art.id}
                        className="py-3 sm:py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 hover:bg-neutral-50/70 dark:hover:bg-neutral-900/50 sm:px-2.5 rounded-lg transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-sans uppercase tracking-wider px-2 py-0.5 rounded bg-[#E6EBF6] dark:bg-neutral-800 text-[#003A9F] dark:text-neutral-200 font-semibold">
                              {art.section === 'standalone' ? 'general' : art.section}
                            </span>
                            {art.is_story_of_the_day && (
                              <span className="text-[10px] font-sans uppercase tracking-wider px-2 py-0.5 rounded bg-[#E6EBF6] dark:bg-blue-950/60 text-[#003A9F] dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold">
                                Lead
                              </span>
                            )}
                            <span className="text-xs font-sans text-neutral-400">
                              {new Date(art.published_at).toLocaleDateString()}
                            </span>
                          </div>
                          <h3 className="font-bold text-neutral-900 dark:text-white text-sm sm:text-base leading-snug">{art.title}</h3>
                          <div className="hidden sm:flex flex-wrap items-center gap-4 text-xs text-neutral-500 dark:text-neutral-400 font-sans">
                            <span className="inline-flex items-center gap-1.5">
                              <svg className="w-3.5 h-3.5 text-neutral-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                              </svg>
                              {art.author_name}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <svg className="w-3.5 h-3.5 text-neutral-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <polyline points="12 6 12 12 16 14" />
                              </svg>
                              {art.read_time_minutes} min
                            </span>
                            <span className="inline-flex items-center gap-1.5 break-all">
                              <svg className="w-3.5 h-3.5 text-neutral-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                              </svg>
                              /{art.slug}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
                          {canManage ? (
                            <button
                              type="button"
                              onClick={() => handleToggleStoryOfTheDay(art.id, Boolean(art.is_story_of_the_day))}
                              className={`px-3 py-1.5 text-xs font-sans border rounded-lg transition-colors text-center ${art.is_story_of_the_day
                                ? 'bg-[#E6EBF6] dark:bg-blue-950/40 text-[#003A9F] dark:text-blue-300 border-blue-200 dark:border-blue-800 hover:bg-blue-100/70'
                                : 'bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-200 border-neutral-300 dark:border-neutral-700 hover:border-neutral-900 dark:hover:border-neutral-400'
                                }`}
                            >
                              {art.is_story_of_the_day ? 'Unpin Lead' : 'Set as Lead'}
                            </button>
                          ) : (
                            <span className="text-xs font-sans text-neutral-400 italic">Read-only</span>
                          )}

                          <div className="relative flex items-stretch">
                            {canManage ? (
                              <div className="w-full sm:w-auto inline-flex items-stretch rounded-lg overflow-hidden border border-[#262522] dark:border-[#EDE9DF]">
                                <button
                                  type="button"
                                  onClick={() => editArticle(art.id)}
                                  className="flex-1 sm:flex-none px-3.5 py-1.5 text-xs font-sans font-semibold bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] hover:bg-[#383632] dark:hover:bg-[#E0DBD0] transition-colors text-center"
                                >
                                  Edit
                                </button>
                                <div className="w-px bg-white/25 dark:bg-neutral-900/20" />
                                <button
                                  type="button"
                                  onClick={() => setOpenArticleMenuId((prev) => (prev === art.id ? null : art.id))}
                                  aria-label="More article actions"
                                  title="More actions"
                                  className="px-2 py-1.5 bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] hover:bg-[#383632] dark:hover:bg-[#E0DBD0] transition-colors flex items-center justify-center"
                                >
                                  <svg className={`w-3.5 h-3.5 transition-transform ${openArticleMenuId === art.id ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M7 10l5 5 5-5z" />
                                  </svg>
                                </button>
                              </div>
                            ) : (
                              <a
                                href={`https://theopenbrief.app/articles/${art.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                className="w-full sm:w-auto px-3 py-2 sm:py-1.5 text-xs font-sans text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:text-black dark:hover:text-white text-center"
                              >
                                Live ↗
                              </a>
                            )}

                            {canManage && openArticleMenuId === art.id && (
                              <div className="absolute right-0 top-full mt-1.5 w-36 bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-lg py-1 z-30 text-xs font-sans">
                                <a
                                  href={`https://theopenbrief.app/articles/${art.slug}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={() => setOpenArticleMenuId(null)}
                                  className="block w-full text-left px-3.5 py-2 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                >
                                  Live ↗
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenArticleMenuId(null)
                                    handleDeleteArticle(art.id, art.title)
                                  }}
                                  className="w-full text-left px-3.5 py-2 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-medium"
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── TAB 2.5: Saved Drafts ── */}
          {activeTab === 'drafts' && (
            <div className="bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-xs space-y-3 sm:space-y-4">
              <div className="flex items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-2.5 sm:pb-3">
                <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white tracking-tight">Saved Drafts</h2>
                <button
                  type="button"
                  onClick={() => {
                    resetForm()
                    setActiveTab('editor')
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] hover:bg-[#383632] dark:hover:bg-[#E0DBD0] transition-colors"
                >
                  + New Draft
                </button>
              </div>

              {loadingDrafts ? (
                <div className="py-10 text-center text-sm text-neutral-400">Loading drafts...</div>
              ) : drafts.length === 0 ? (
                <div className="py-10 text-center text-sm text-neutral-400">
                  No saved drafts yet. Use &ldquo;Save Draft&rdquo; in the Writing Desk to save work in progress.
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {drafts.map((draft) => {
                    const canManage =
                      profile?.role === 'editor' ||
                      draft.author_id === profile?.id ||
                      canReviewAuthor(profile, draft.author_desk_track, draft.author_role)
                    const canApproveDraft =
                      profile?.role === 'editor' ||
                      (canReviewAuthor(profile, draft.author_desk_track, draft.author_role) &&
                        canDirectPublish(profile, draft.section))
                    const displaySec = draft.section === 'standalone' ? 'General' : draft.section

                    return (
                      <div
                        key={draft.id}
                        className="py-3 sm:py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-sans">
                            <span className="uppercase font-bold px-2 py-0.5 bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-200 rounded">
                              {displaySec}
                            </span>
                            {draft.status === 'pending_review' ? (
                              <span className="uppercase font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-950/60 text-[#003A9F] dark:text-blue-300 rounded">
                                PENDING REVIEW
                              </span>
                            ) : (
                              <span className="uppercase font-bold px-2 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 rounded">
                                DRAFT
                              </span>
                            )}
                            <span className="text-slate-400">
                              {new Date((draft as any).updated_at || draft.published_at).toLocaleDateString()}
                            </span>
                          </div>
                          <h3 className="font-bold text-base text-slate-900 dark:text-white tracking-tight truncate">
                            {draft.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-4 text-xs font-sans text-slate-400">
                            <span>{draft.author_name}</span>
                            <span>{draft.read_time_minutes} min read</span>
                            <span className="break-all">/{draft.slug}</span>
                          </div>
                        </div>

                        {canManage && (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {isReviewer && canApproveDraft && draft.status === 'pending_review' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await fetch('/api/articles', {
                                      method: 'PATCH',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ id: draft.id, status: 'published' }),
                                    })
                                    if (!res.ok) throw new Error('Failed to approve article')
                                    setMessage({ type: 'success', text: `Approved & published "${draft.title}".` })
                                    fetchDrafts()
                                    fetchArchive()
                                  } catch (err: any) {
                                    setMessage({ type: 'error', text: err.message })
                                  }
                                }}
                                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#003A9F] hover:bg-blue-800 rounded-lg transition-colors"
                              >
                                Approve &amp; Publish
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => editArticle(draft.id)}
                              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-black dark:hover:text-white border border-slate-200 dark:border-neutral-700 rounded-lg hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors"
                            >
                              Continue Writing
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteArticle(draft.id, draft.title)}
                              disabled={deleting}
                              className="px-3.5 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── TAB 2.75: This Day in History ── */}
          {activeTab === 'history' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
              <div className="lg:col-span-7 bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-xs space-y-3.5 sm:space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 pb-2.5 sm:pb-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white tracking-tight">
                      This Day in History
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Appears on the homepage under Top Picks of the Day.
                    </p>
                  </div>
                  {historyEditId && (
                    <button
                      type="button"
                      onClick={resetHistoryForm}
                      className="px-3 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveHistory} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Headline / Event Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={historyTitle}
                      onChange={(e) => setHistoryTitle(e.target.value)}
                      placeholder="e.g. Birth Date of M.S. Dhoni"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Calendar Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={historyEntryDate}
                        onChange={(e) => {
                          const val = e.target.value
                          setHistoryEntryDate(val)
                          if (!historySlugTouched && val) {
                            setHistorySlug(val)
                          }
                        }}
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Shareable Slug
                      </label>
                      <input
                        type="text"
                        value={historySlug}
                        onChange={(e) => {
                          setHistorySlug(e.target.value)
                          setHistorySlugTouched(true)
                        }}
                        placeholder="YYYY-MM-DD"
                        className="w-full px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Historical Year / Label
                      </label>
                      <input
                        type="text"
                        value={historyYear}
                        onChange={(e) => setHistoryYear(e.target.value)}
                        placeholder="e.g.July 7, 1981"
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Standfirst / Card Summary (2–3 lines) *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={historySummary}
                      onChange={(e) => setHistorySummary(e.target.value)}
                      placeholder="Short preview shown on the homepage card and as the standfirst..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F] leading-relaxed"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        Full Article / Reference Body (Markdown)
                      </label>
                      <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-0.5 rounded-lg text-[11px] border border-neutral-200 dark:border-neutral-700">
                        <button
                          type="button"
                          onClick={() => setHistoryEditorMode('edit')}
                          className={`px-2.5 py-1 rounded-md ${historyEditorMode === 'edit' ? 'bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] font-semibold' : 'text-neutral-500 dark:text-neutral-400'}`}
                        >
                          Write
                        </button>
                        <button
                          type="button"
                          onClick={() => setHistoryEditorMode('preview')}
                          className={`px-2.5 py-1 rounded-md ${historyEditorMode === 'preview' ? 'bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] font-semibold' : 'text-neutral-500 dark:text-neutral-400'}`}
                        >
                          Preview
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 rounded-t-xl border border-b-0 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-xs">
                      <button type="button" onClick={() => insertHistoryMarkdown('**', '**')} className="px-2 py-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 font-bold" title="Bold">B</button>
                      <button type="button" onClick={() => insertHistoryMarkdown('*', '*')} className="px-2 py-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 italic font-serif" title="Italic">I</button>
                      <button type="button" onClick={() => insertHistoryMarkdown('## ')} className="px-2 py-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 font-semibold" title="Heading 2">H2</button>
                      <button type="button" onClick={() => insertHistoryMarkdown('> ')} className="px-2 py-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800" title="Quote">❝</button>
                      <button type="button" onClick={() => insertHistoryList('ul')} className="px-2 py-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800" title="Bullet List">• List</button>
                      <button type="button" onClick={() => insertHistoryList('ol')} className="px-2 py-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 font-mono" title="Numbered List">1. List</button>
                      <button type="button" onClick={() => insertHistoryMarkdown('[', '](https://)')} className="px-2 py-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800" title="Link">Link</button>
                    </div>

                    {historyEditorMode === 'edit' ? (
                      <textarea
                        ref={historyTextareaRef}
                        rows={7}
                        value={historyContent}
                        onChange={(e) => setHistoryContent(e.target.value)}
                        onKeyDown={handleHistoryKeyDown}
                        placeholder="Write the full historical note or reference breakdown in Markdown..."
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-b-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F] leading-relaxed"
                      />
                    ) : (
                      <div className="p-4 border border-neutral-200 dark:border-neutral-700 rounded-b-xl bg-white dark:bg-[#121212] min-h-[180px] text-sm">
                        <MarkdownViewer content={historyContent} />
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Cover Image (Optional)
                      </label>
                      <WebPUploader
                        coverImageUrl={historyImageUrl}
                        onUploadComplete={(url) => setHistoryImageUrl(url)}
                        onRemove={() => setHistoryImageUrl('')}
                        slug={historyTitle || 'history-card'}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Image Caption (Optional)
                      </label>
                      <input
                        type="text"
                        value={historyImageCaption}
                        onChange={(e) => setHistoryImageCaption(e.target.value)}
                        placeholder="e.g. Official Potrait, 2023"
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Link URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={historyLinkUrl}
                      onChange={(e) => setHistoryLinkUrl(e.target.value)}
                      placeholder="https://theopenbrief.app/articles/..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingHistory}
                    className="w-full sm:w-auto px-6 py-2.5 bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] font-semibold text-xs rounded-xl hover:bg-[#383632] dark:hover:bg-[#E0DBD0] transition-colors disabled:opacity-50"
                  >
                    {savingHistory
                      ? 'Saving...'
                      : !canPublishHistory
                        ? 'Submit for Review'
                        : historyEditId
                          ? 'Update Entry'
                          : 'Publish to Homepage'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-neutral-100 dark:border-neutral-800 pb-3">
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white tracking-tight">
                    Published Entries
                  </h3>
                  <span className="text-xs font-sans text-neutral-400">{historyEntries.length} total</span>
                </div>
                {loadingHistory ? (
                  <p className="py-8 text-center text-xs text-neutral-400">Loading history entries...</p>
                ) : historyEntries.length === 0 ? (
                  <p className="py-8 text-center text-xs text-neutral-400">
                    No entries yet. Publish one to display it on the homepage.
                  </p>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-[600px] overflow-y-auto pr-1">
                    {historyEntries.map((item) => {
                      const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
                      const isPendingReview = item.status === 'pending_review'
                      const isLiveToday = !isPendingReview && item.entry_date === todayIst
                      const isScheduled = !isPendingReview && Boolean(item.entry_date && item.entry_date > todayIst)
                      return (
                        <div key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0 flex-wrap">
                              {isPendingReview && (
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-[#003A9F] dark:text-blue-300">
                                  Pending Review
                                </span>
                              )}
                              {isLiveToday && (
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#E6EBF6] dark:bg-blue-950/60 text-[#003A9F] dark:text-blue-300">
                                  Live Today
                                </span>
                              )}
                              {isScheduled && (
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                                  Scheduled
                                </span>
                              )}
                              {item.entry_date && (
                                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                                  {item.entry_date}
                                </span>
                              )}
                              {item.year_label && (
                                <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                                  • {item.year_label}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isReviewer && isPendingReview && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      const res = await fetch('/api/history', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                          id: item.id,
                                          title: item.title,
                                          slug: item.slug,
                                          entry_date: item.entry_date,
                                          year_label: item.year_label || '',
                                          summary: item.summary,
                                          content: item.content || '',
                                          image_url: item.image_url || '',
                                          image_caption: item.image_caption || '',
                                          link_url: item.link_url || '',
                                          status: 'published',
                                        }),
                                      })
                                      if (!res.ok) throw new Error('Failed to approve entry')
                                      setMessage({ type: 'success', text: `Approved & published "${item.title}".` })
                                      fetchHistory()
                                    } catch (err: any) {
                                      setMessage({ type: 'error', text: err.message })
                                    }
                                  }}
                                  className="px-2.5 py-1 text-xs font-semibold bg-[#003A9F] text-white rounded-lg hover:bg-blue-800"
                                >
                                  Approve
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setHistoryEditId(item.id)
                                  setHistoryTitle(item.title)
                                  setHistoryEntryDate(item.entry_date || new Date().toISOString().slice(0, 10))
                                  setHistorySlug(item.slug || item.entry_date || '')
                                  setHistorySlugTouched(true)
                                  setHistoryYear(item.year_label || '')
                                  setHistorySummary(item.summary)
                                  setHistoryContent(item.content || '')
                                  setHistoryEditorMode('edit')
                                  setHistoryImageUrl(item.image_url || '')
                                  setHistoryImageCaption(item.image_caption || '')
                                  setHistoryLinkUrl(item.link_url || '')
                                }}
                                className="px-2.5 py-1 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteHistory(item.id)}
                                className="px-2.5 py-1 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          <h4 className="text-sm font-bold text-neutral-900 dark:text-white line-clamp-1">{item.title}</h4>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2">{item.summary}</p>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── TAB 3: My Profile ── */}
          {activeTab === 'profile' && (
            <div className="w-full bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-3 pb-2.5 sm:pb-3 border-b border-neutral-200 dark:border-neutral-800">
                <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white tracking-tight">My Profile</h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('faq')}
                    title="FAQ"
                    aria-label="FAQ"
                    className="w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#121212] text-neutral-700 dark:text-neutral-200 hover:border-[#003A9F] hover:text-[#003A9F] dark:hover:text-blue-400 transition-colors flex items-center justify-center"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Sign Out"
                    aria-label="Sign Out"
                    className="w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#121212] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors flex items-center justify-center"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
                    </svg>
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-3.5">
                {/* Avatar Row: Compact Circular Preview + Change/Remove Buttons */}
                <div className="flex items-center gap-3 pb-3.5 border-b border-neutral-100 dark:border-neutral-800">
                  <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-blue-200 dark:border-blue-900 bg-[#E6EBF6] dark:bg-blue-950/60 flex items-center justify-center shrink-0">
                    {profileAvatarUrl ? (
                      <img src={profileAvatarUrl} alt={profileName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-bold text-[#003A9F] dark:text-blue-300 text-base">
                        {(profileName || 'A').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <WebPUploader
                      coverImageUrl={profileAvatarUrl}
                      onUploadComplete={(url) => setProfileAvatarUrl(url)}
                      onRemove={() => setProfileAvatarUrl('')}
                      folder="avatars"
                      slug={profile?.id || 'avatar'}
                      compact
                    />
                  </div>
                </div>


                {/* Display Name & Editable Public Profile Badge */}
                <div className={`grid grid-cols-1 ${(profile?.can_edit_badge || profile?.role === 'editor') ? 'sm:grid-cols-2' : ''} gap-3`}>
                  <div>
                    <label className="block text-[11px] font-sans uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold mb-1">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      required
                      placeholder="e.g. AnandhuKrishne"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-300 transition-all"
                    />
                  </div>

                  {(profile?.can_edit_badge || profile?.role === 'editor') && (
                    <div>
                      <label className="block text-[11px] font-sans uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold mb-1">
                        Editorial Badge Label
                      </label>
                      <input
                        type="text"
                        value={profileBadgeLabel}
                        onChange={(e) => setProfileBadgeLabel(e.target.value)}
                        placeholder="e.g. Sub-Editor at Business & Economy"
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-300 transition-all"
                      />
                    </div>
                  )}
                </div>

                {/* Author Bio */}
                <div>
                  <label className="block text-[11px] font-sans uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold mb-1">
                    Author Bio
                  </label>
                  <textarea
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                    rows={3}
                    placeholder="A short sentence or two about your editorial background or focus area..."
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-300 transition-all leading-relaxed"
                  />
                </div>

                {/* Side-by-Side Account Email & Editorial Role */}
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-sans uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold mb-1">
                      Account Email
                    </label>
                    <input
                      type="text"
                      value={profile?.email || ''}
                      disabled
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-neutral-50 dark:bg-[#121212] text-neutral-500 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 rounded-lg cursor-not-allowed font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-sans uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold mb-1">
                      Editorial Role
                    </label>
                    <div className="flex flex-wrap items-center gap-2.5 px-3 py-2 bg-neutral-50 dark:bg-[#121212] border border-neutral-200 dark:border-neutral-700 rounded-lg">
                      <span className="px-2 py-0.5 text-[10px] font-sans uppercase font-bold rounded bg-[#003A9F] text-white">
                        {profile?.role}
                      </span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-300">
                        {profile?.role === 'editor'
                          ? 'Full editorial & system access'
                          : profile?.role === 'sub-editor'
                            ? `Desk lead (${profile?.desk_track || 'general'})`
                            : 'Draft & submit for review'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full sm:w-auto py-2.5 px-5 bg-[#262522] hover:bg-[#383632] dark:bg-[#EDE9DF] dark:hover:bg-[#E0DBD0] text-[#FAF7F2] dark:text-[#1E1D1B] font-semibold text-xs sm:text-sm rounded-lg transition-colors disabled:opacity-50 shadow-xs"
                >
                  {savingProfile ? 'Saving Profile...' : 'Save Profile Changes'}
                </button>
              </form>

              {/* Studio Attribution & Links (Moved from main footer) */}
              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-sans text-neutral-400">
                <p>© {new Date().getFullYear()} TheOpenBrief. All rights reserved.</p>
                <div className="flex items-center gap-3">
                  <span>
                    Developed by{' '}
                    <a
                      href="https://anandhukrishne.github.io"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white transition-colors underline"
                    >
                      AnandhuKrishne
                    </a>
                  </span>
                  <span>•</span>
                  <a
                    href="https://theopenbrief.app"
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white transition-colors underline"
                  >
                    theopenbrief.app ↗
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 3.5: Author Studio FAQ ── */}
          {activeTab === 'faq' && (
            <div className="w-full bg-white dark:bg-[#181818] border border-slate-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-100 dark:border-neutral-800 pb-4">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">Author Studio FAQ</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    q: 'How do Drafts vs Publish Article work?',
                    a: 'Clicking Save Draft stores your story privately in the Drafts tab without publishing it to theopenbrief.app. Click Publish Article whenever you are ready to go live.',
                  },
                  {
                    q: 'How are Cover Images optimized?',
                    a: 'Every uploaded Cover Image or Avatar is automatically resized and compressed to WebP in your browser before being stored in Supabase Storage.',
                  },
                  {
                    q: 'What does Feature as Story of the Day do?',
                    a: 'Enabling this toggle pins your story to the lead hero slot on the homepage. Only one article is pinned at a time.',
                  },
                  {
                    q: 'What Markdown formatting is supported?',
                    a: 'Use H2/H3 headings, **bold**, *italic*, > blockquotes, - bullet lists, code blocks, --- dividers, and [label](url) links. Use Split or Preview to inspect your layout.',
                  },
                  {
                    q: 'What are the editorial roles?',
                    a: 'Writers can draft and manage their own articles. Editors can edit or delete any article and manage staff. Admins have full system access.',
                  },
                  {
                    q: 'How do I update my public byline and avatar?',
                    a: 'Open Settings from the sidebar or your top-right avatar menu to update your Display Name, Tag, Author Bio, and Avatar.',
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-900/60 border border-slate-200/80 dark:border-neutral-800 space-y-1.5"
                  >
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.q}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB 4: Staff & Password Access (Admin & Editor Only) ── */}
          {activeTab === 'staff' && isStaffManager && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-6 items-start">
              {/* Left Form: Add a Member (5 cols, collapsible under "Add Member +" on mobile) */}
              <div className="lg:col-span-5 bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-xs space-y-3 sm:space-y-4">
                <button
                  type="button"
                  onClick={() => setMobileAddMemberOpen((v) => !v)}
                  className="w-full flex lg:hidden items-center justify-between text-left"
                >
                  <span className="text-base font-bold text-neutral-900 dark:text-white tracking-tight">
                    Add Member
                  </span>
                  <span className="w-8 h-8 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm font-bold text-neutral-800 dark:text-neutral-200 flex items-center justify-center">
                    {mobileAddMemberOpen ? '×' : '+'}
                  </span>
                </button>

                <div className="hidden lg:flex items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white tracking-tight">Add a Member</h3>
                  <span className="text-[11px] text-neutral-400">* required</span>
                </div>

                <form onSubmit={handleCreateStaff} className={`${mobileAddMemberOpen ? 'block pt-2 border-t border-neutral-100 dark:border-neutral-800' : 'hidden'} lg:block space-y-3`}>
                  <div>
                    <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-1.5">
                      Full Display Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={staffName}
                      onChange={(e) => setStaffName(e.target.value)}
                      placeholder="e.g., Clara Vance"
                      className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F] transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-1.5">
                      Login Username / Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="e.g., cvance@theopenbrief.app"
                      className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F] transition-all font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-1.5">
                      Access Password *
                    </label>
                    <input
                      type="text"
                      required
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="Assign strong password"
                      className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F] transition-all font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-1.5">
                      Editorial Role &amp; Permissions
                    </label>
                    <div className="relative" ref={staffRoleMenuRef}>
                      <button
                        type="button"
                        onClick={() => setStaffRoleMenuOpen((v) => !v)}
                        className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-xl flex items-center justify-between gap-2 hover:border-[#003A9F] transition-colors text-left"
                      >
                        <span>
                          {staffRole === 'writer'
                            ? 'Staff Writer (Draft & Submit Only)'
                            : staffRole === 'sub-editor'
                              ? 'Sub-Editor (Desk & Section Publish)'
                              : 'Editor (Full System Access)'}
                        </span>
                        <svg className={`w-4 h-4 text-slate-400 transition-transform ${staffRoleMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor">
                          <path d="M7 10l5 5 5-5z" />
                        </svg>
                      </button>

                      {staffRoleMenuOpen && (
                        <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#181818] border border-[#D3D5D7] dark:border-neutral-700 rounded-xl shadow-lg py-1.5 z-30 text-xs">
                          {[
                            { value: 'writer', label: 'Staff Writer (Draft & Submit Only)' },
                            { value: 'sub-editor', label: 'Sub-Editor (Desk & Section Publish)' },
                            { value: 'editor', label: 'Editor (Full System Access)' },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                const nextRole = opt.value as RoleType
                                setStaffRole(nextRole)
                                if (nextRole === 'editor' || nextRole === 'sub-editor') {
                                  setStaffCanEditBadge(true)
                                }
                                setStaffRoleMenuOpen(false)
                              }}
                              className={`w-full text-left px-3.5 py-2 flex items-center justify-between hover:bg-[#E6EBF6]/70 dark:hover:bg-neutral-800 transition-colors ${staffRole === opt.value
                                ? 'font-semibold text-[#003A9F] dark:text-blue-400 bg-[#E6EBF6]/40 dark:bg-neutral-800/60'
                                : 'text-slate-700 dark:text-slate-200'
                                }`}
                            >
                              <span>{opt.label}</span>
                              {staffRole === opt.value && (
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-1.5">
                      Beat / Title
                    </label>
                    <input
                      type="text"
                      value={staffBeat}
                      onChange={(e) => setStaffBeat(e.target.value)}
                      placeholder="e.g., Senior Science Correspondent"
                      className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F] transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-1.5">
                        Desk Track
                      </label>
                      <select
                        value={staffDeskTrack}
                        onChange={(e) => setStaffDeskTrack(e.target.value as DeskTrackType)}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F]"
                      >
                        <option value="humanities">Humanities &amp; Economy</option>
                        <option value="tech">Tech &amp; Science</option>
                        <option value="general">General</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-1.5">
                        Badge Label
                      </label>
                      <input
                        type="text"
                        value={staffBadgeLabel}
                        onChange={(e) => setStaffBadgeLabel(e.target.value)}
                        placeholder="e.g., Sub-Editor at Business & Economy"
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003A9F]"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={staffCanEditBadge}
                      onChange={(e) => setStaffCanEditBadge(e.target.checked)}
                      className="rounded border-neutral-300"
                    />
                    <span>Allow user to edit their public badge label</span>
                  </label>

                  {staffRole === 'sub-editor' && (
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                        Direct Publish Sections
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {SECTION_PERMISSION_OPTIONS.map((sec) => {
                          const checked = staffDirectSections.includes(sec.id)
                          return (
                            <label
                              key={sec.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-[#E6EBF6] dark:bg-blue-950/60 border-[#003A9F] text-[#003A9F] dark:text-blue-300 font-semibold'
                                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                                }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  setStaffDirectSections((prev) =>
                                    e.target.checked
                                      ? [...prev, sec.id]
                                      : prev.filter((s) => s !== sec.id)
                                  )
                                }}
                                className="hidden"
                              />
                              <span>{sec.label}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={savingStaff}
                    className="w-full py-3 sm:py-2.5 px-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold text-xs rounded-xl hover:bg-black dark:hover:bg-neutral-200 transition-colors disabled:opacity-50 shadow-xs"
                  >
                    {savingStaff ? 'Saving User Credentials...' : 'Save User Credentials'}
                  </button>
                </form>
              </div>

              {/* Right Team: Mobile Cards + Desktop Table (7 cols) */}
              <div className="lg:col-span-7 bg-white dark:bg-[#181818] border border-neutral-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-xs space-y-2.5 sm:space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-neutral-200 dark:border-neutral-800">
                  <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white tracking-tight">Authorized Newsroom Team</h3>
                  <span className="text-xs font-sans text-neutral-400">{staffList.length} members</span>
                </div>

                {loadingStaff ? (
                  <div className="py-10 text-center text-xs font-sans text-neutral-400">
                    Loading newsroom roster...
                  </div>
                ) : (
                  <>
                    {/* Mobile Staff Cards (< md) */}
                    <div className="md:hidden divide-y divide-neutral-100 dark:divide-neutral-800">
                      {staffList.map((m) => {
                        const isSelf = m.id === profile?.id
                        return (
                          <div key={m.id} className="py-2.5 first:pt-1 last:pb-1 space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 space-y-0.5">
                                <div className="font-bold text-sm text-neutral-900 dark:text-white truncate">{m.name}</div>
                                <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                                  {m.badge_label || m.beat || (m.role === 'editor' ? 'Editor-in-Chief' : 'Staff Contributor')}
                                </div>
                              </div>
                              <span
                                className={`uppercase text-[10px] px-2 py-0.5 rounded font-bold shrink-0 font-sans ${m.role === 'editor'
                                  ? 'bg-[#E6EBF6] text-[#003A9F] dark:bg-blue-950/60 dark:text-blue-300'
                                  : m.role === 'sub-editor'
                                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                                    : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                                  }`}
                              >
                                {m.role}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStaffMember(m)
                                  setEditPasswordValue('')
                                  setEditRoleValue(m.role)
                                  setEditDeskTrackValue((m.desk_track as DeskTrackType) || 'general')
                                  setEditBadgeLabelValue(m.badge_label || '')
                                  setEditCanEditBadgeValue(Boolean(m.can_edit_badge))
                                  setEditDirectSectionsValue(m.direct_publish_sections || [])
                                }}
                                className="flex-1 py-1.5 text-xs font-sans border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-700 dark:text-neutral-200 hover:border-black dark:hover:border-neutral-400"
                              >
                                Edit Role / Password
                              </button>
                              {isSelf ? (
                                <span className="px-3 py-1.5 text-[11px] font-sans text-neutral-400 italic">(You)</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStaff(m.id, m.name)}
                                  className="px-3 py-1.5 text-xs font-sans text-neutral-600 dark:text-neutral-300 border border-neutral-300 dark:border-neutral-700 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {/* Desktop Staff Table (>= md) */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-400 font-sans text-[10px] uppercase tracking-wider">
                            <th className="pb-3 font-semibold">Staff Member</th>
                            <th className="pb-3 font-semibold">Username</th>
                            <th className="pb-3 font-semibold">Password</th>
                            <th className="pb-3 font-semibold">Role</th>
                            <th className="pb-3 font-semibold text-right">Manage</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                          {staffList.map((m) => {
                            const isSelf = m.id === profile?.id
                            return (
                              <tr key={m.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/40 transition-colors">
                                <td className="py-3.5 pr-3">
                                  <div className="font-bold text-neutral-900 dark:text-white">{m.name}</div>
                                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-normal">
                                    {m.badge_label || m.beat || (m.role === 'editor' ? 'Editor-in-Chief' : 'Staff Contributor')}
                                    {m.desk_track ? ` • ${m.desk_track}` : ''}
                                  </div>
                                </td>
                                <td className="py-3.5 pr-3 font-sans text-neutral-600 dark:text-neutral-300 text-[11px]">
                                  {m.email}
                                </td>
                                <td className="py-3.5 pr-3 font-sans text-neutral-700 dark:text-neutral-300">
                                  <span className="bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-300 px-2 py-0.5 rounded text-[10px] uppercase font-semibold">
                                    Supabase Auth (Hashed)
                                  </span>
                                </td>
                                <td className="py-3.5 pr-3">
                                  <span
                                    className={`uppercase text-[10px] px-2 py-0.5 rounded font-bold inline-block font-sans ${m.role === 'editor'
                                      ? 'bg-[#E6EBF6] text-[#003A9F] dark:bg-blue-950/60 dark:text-blue-300'
                                      : m.role === 'sub-editor'
                                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                                        : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                                      }`}
                                  >
                                    {m.role}
                                  </span>
                                </td>
                                <td className="py-3.5 text-right space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingStaffMember(m)
                                      setEditPasswordValue('')
                                      setEditRoleValue(m.role)
                                      setEditDeskTrackValue((m.desk_track as DeskTrackType) || 'general')
                                      setEditBadgeLabelValue(m.badge_label || '')
                                      setEditCanEditBadgeValue(Boolean(m.can_edit_badge))
                                      setEditDirectSectionsValue(m.direct_publish_sections || [])
                                    }}
                                    className="p-1.5 text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition-colors inline-block"
                                    title="Edit Password / Role"
                                  >
                                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                                    </svg>
                                  </button>
                                  {isSelf ? (
                                    <span className="text-[10px] font-sans text-neutral-400 italic">(You)</span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteStaff(m.id, m.name)}
                                      className="p-1.5 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition-colors inline-block"
                                      title="Revoke Access"
                                    >
                                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                        <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                                      </svg>
                                    </button>
                                  )}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>

              {/* Modal: Edit Staff Member's Password & Role */}
              {editingStaffMember && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
                  <div className="bg-white dark:bg-[#181818] rounded-t-2xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-neutral-200 dark:border-neutral-800 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
                      <div className="min-w-0 pr-2">
                        <h4 className="font-bold text-neutral-900 dark:text-white">Edit Staff Credentials</h4>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 font-sans mt-0.5 truncate">
                          {editingStaffMember.name} ({editingStaffMember.email})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingStaffMember(null)}
                        className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                        </svg>
                      </button>
                    </div>

                    <form onSubmit={handleSaveStaffEdit} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          New Access Password
                        </label>
                        <input
                          type="text"
                          required
                          value={editPasswordValue}
                          onChange={(e) => setEditPasswordValue(e.target.value)}
                          placeholder="Enter new password"
                          className="w-full px-3 py-2.5 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#003A9F] font-sans"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Editorial Role
                        </label>
                        <div className="relative" ref={editRoleMenuRef}>
                          <button
                            type="button"
                            onClick={() => setEditRoleMenuOpen((v) => !v)}
                            className="w-full px-3 py-2.5 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-lg flex items-center justify-between gap-2 hover:border-[#003A9F] transition-colors text-left"
                          >
                            <span>
                              {editRoleValue === 'writer'
                                ? 'Staff Writer'
                                : editRoleValue === 'sub-editor'
                                  ? 'Sub-Editor'
                                  : 'Editor'}
                            </span>
                            <svg className={`w-4 h-4 text-slate-400 transition-transform ${editRoleMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor">
                              <path d="M7 10l5 5 5-5z" />
                            </svg>
                          </button>
                          {editRoleMenuOpen && (
                            <div className="absolute left-0 right-0 mt-1 bg-white dark:bg-[#181818] border border-[#D3D5D7] dark:border-neutral-700 rounded-xl shadow-lg py-1 z-30 text-xs">
                              {[
                                { value: 'writer', label: 'Staff Writer' },
                                { value: 'sub-editor', label: 'Sub-Editor' },
                                { value: 'editor', label: 'Editor' },
                              ].map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => {
                                    setEditRoleValue(opt.value as RoleType)
                                    setEditRoleMenuOpen(false)
                                  }}
                                  className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-[#E6EBF6]/70 dark:hover:bg-neutral-800 ${editRoleValue === opt.value
                                    ? 'font-semibold text-[#003A9F] dark:text-blue-400'
                                    : 'text-slate-700 dark:text-slate-200'
                                    }`}
                                >
                                  <span>{opt.label}</span>
                                  {editRoleValue === opt.value && (
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 font-bold mb-1">
                            Desk Track
                          </label>
                          <select
                            value={editDeskTrackValue}
                            onChange={(e) => setEditDeskTrackValue(e.target.value as DeskTrackType)}
                            className="w-full px-3 py-2 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-lg"
                          >
                            <option value="humanities">Humanities &amp; Economy</option>
                            <option value="tech">Tech &amp; Science</option>
                            <option value="general">General</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 font-bold mb-1">
                            Badge Label
                          </label>
                          <input
                            type="text"
                            value={editBadgeLabelValue}
                            onChange={(e) => setEditBadgeLabelValue(e.target.value)}
                            placeholder="e.g., Sub-Editor at Business & Economy"
                            className="w-full px-3 py-2 text-xs bg-white dark:bg-[#121212] text-slate-900 dark:text-slate-100 border border-[#D3D5D7] dark:border-neutral-700 rounded-lg"
                          />
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editCanEditBadgeValue}
                          onChange={(e) => setEditCanEditBadgeValue(e.target.checked)}
                          className="rounded border-neutral-300"
                        />
                        <span>Allow user to edit their own badge label</span>
                      </label>

                      {editRoleValue === 'sub-editor' && (
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-sans uppercase tracking-wider text-slate-500 font-bold">
                            Direct Publish Sections
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {SECTION_PERMISSION_OPTIONS.map((sec) => {
                              const checked = editDirectSectionsValue.includes(sec.id)
                              return (
                                <label
                                  key={sec.id}

                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                                    checked
                                      ? 'bg-[#E6EBF6] dark:bg-blue-950/60 border-[#003A9F] text-[#003A9F] dark:text-blue-300 font-semibold'
                                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                                    }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      setEditDirectSectionsValue((prev) =>
                                        e.target.checked
                                          ? [...prev, sec.id]
                                          : prev.filter((s) => s !== sec.id)
                                      )
                                    }}
                                    className="hidden"
                                  />
                                  <span>{sec.label}</span>
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingStaffMember(null)}
                          className="px-4 py-2 text-xs text-slate-600 hover:text-black border border-slate-200 rounded-lg"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={updatingStaff}
                          className="px-4 py-2 text-xs bg-[#262522] dark:bg-[#EDE9DF] text-[#FAF7F2] dark:text-[#1E1D1B] font-semibold rounded-lg hover:bg-[#383632] dark:hover:bg-[#E0DBD0] transition-colors disabled:opacity-50"
                        >
                          {updatingStaff ? 'Updating...' : 'Save New Password'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      {/* ── Sticky Mobile Publish Action Bar (Visible on < lg when in Writing Desk) ── */}
      {activeTab === 'editor' && (
        <div className="lg:hidden fixed bottom-[56px] inset-x-0 z-20 bg-white/95 dark:bg-[#181818]/95 backdrop-blur-xs border-t border-neutral-200 dark:border-neutral-800 px-3 py-2 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => publishArticle('draft')}
            disabled={savingDraft || publishing || !canEditCurrent}
            className="px-3 py-2 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 font-semibold text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 disabled:opacity-50 text-center"
          >
            {savingDraft ? 'Saving...' : 'Save Draft'}
          </button>

          <button
            type="button"
            onClick={() => setEditorMode((m) => (m === 'preview' ? 'edit' : 'preview'))}
            className={`px-3 py-2 font-semibold text-xs rounded-lg border transition-colors text-center ${editorMode === 'preview'
              ? 'bg-[#003A9F] text-white border-[#003A9F]'
              : 'bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 border-neutral-300 dark:border-neutral-700'
              }`}
          >
            {editorMode === 'preview' ? 'Write' : 'Preview'}
          </button>

          <button
            type="button"
            onClick={() => publishArticle('published')}
            disabled={publishing || savingDraft || !canEditCurrent}
            className="px-3 py-2 bg-[#262522] hover:bg-[#383632] dark:bg-[#EDE9DF] dark:hover:bg-[#E0DBD0] text-[#FAF7F2] dark:text-[#1E1D1B] font-semibold text-xs rounded-lg transition-colors disabled:opacity-50 text-center"
          >
            {publishing
              ? !canPublishCurrentSection
                ? 'Submitting...'
                : 'Publishing...'
              : !canPublishCurrentSection
                ? 'Submit for Review'
                : editingId
                  ? 'Update'
                  : 'Publish'}
          </button>
        </div>
      )}

      {/* ── Fixed Mobile Bottom Tab Bar (< sm) ── */}
      <nav
        ref={mobileNavRef}
        className="sm:hidden select-none fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#181818]/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 h-[56px] px-1.5 flex items-center gap-1 overflow-hidden"
      >
        {mobileIndicator.visible && (
          <div
            aria-hidden="true"
            style={{
              transform: `translate3d(${mobileIndicator.left}px, 0, 0)`,
              width: `${mobileIndicator.width}px`,
            }}
            className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 z-0 rounded-full bg-[#E6EBF6] dark:bg-blue-500/20 transition-all duration-300 ease-out"
          />
        )}

        <button
          type="button"
          data-tab="editor"
          onClick={() => setActiveTab('editor')}
          className="relative z-10 flex-1 flex items-center justify-center h-full py-1.5"
        >
          <span
            className={`w-full h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-sans transition-colors rounded-full ${activeTab === 'editor'
              ? 'text-[#003A9F] dark:text-blue-400 font-bold'
              : 'text-neutral-400 dark:text-neutral-500'
              }`}
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
            </svg>
            Write
          </span>
        </button>

        <button
          type="button"
          data-tab="archive"
          onClick={() => { setActiveTab('archive'); fetchArchive() }}
          className="relative z-10 flex-1 flex items-center justify-center h-full py-1.5"
        >
          <span
            className={`w-full h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-sans transition-colors rounded-full ${activeTab === 'archive'
              ? 'text-[#003A9F] dark:text-blue-400 font-bold'
              : 'text-neutral-400 dark:text-neutral-500'
              }`}
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
            </svg>
            Articles
          </span>
        </button>

        <button
          type="button"
          data-tab="drafts"
          onClick={() => { setActiveTab('drafts'); fetchDrafts() }}
          className="relative z-10 flex-1 flex items-center justify-center h-full py-1.5"
        >
          <span
            className={`w-full h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-sans transition-colors rounded-full ${activeTab === 'drafts'
              ? 'text-[#003A9F] dark:text-blue-400 font-bold'
              : 'text-neutral-400 dark:text-neutral-500'
              }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            Drafts
          </span>
        </button>

        {isStaffManager && (
          <button
            type="button"
            data-tab="staff"
            onClick={() => { setActiveTab('staff'); fetchStaff() }}
            className="relative z-10 flex-1 flex items-center justify-center h-full py-1.5"
          >
            <span
              className={`w-full h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-sans transition-colors rounded-full ${activeTab === 'staff'
                ? 'text-[#003A9F] dark:text-blue-400 font-bold'
                : 'text-neutral-400 dark:text-neutral-500'
                }`}
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
              </svg>
              Staff
            </span>
          </button>
        )}

        <button
          type="button"
          data-tab="profile"
          onClick={() => setActiveTab('profile')}
          className="relative z-10 flex-1 flex items-center justify-center h-full py-1.5"
        >
          <span
            className={`w-full h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-sans transition-colors rounded-full ${activeTab === 'profile'
              ? 'text-[#003A9F] dark:text-blue-400 font-bold'
              : 'text-neutral-400 dark:text-neutral-500'
              }`}
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
            Settings
          </span>
        </button>
      </nav>
    </div>
  )
}

function renderInlineFormatting(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|\[[^\]]+\]\([^)]+\))/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-bold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={i} className="italic">{part.slice(1, -1)}</em>
    }
    if (part.startsWith('~~') && part.endsWith('~~')) {
      return <del key={i} className="line-through text-slate-400">{part.slice(2, -2)}</del>
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      return (
        <a key={i} href={linkMatch[2]} target="_blank" rel="noreferrer" className="underline text-[#003A9F] dark:text-[#009FAF] font-medium">
          {linkMatch[1]}
        </a>
      )
    }
    return part
  })
}

function MarkdownViewer({ content }: { content: string }) {
  if (!content) return <p className="text-slate-400 italic">No content written yet...</p>

  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const rawBlocks = normalized.split(/\n{2,}/)
  const isUnorderedBlock = (b: string) => {
    const lines = b.trim().split('\n').filter(Boolean)
    return lines.length > 0 && lines.every((line) => /^\s*[-*]\s+/.test(line))
  }
  const isOrderedBlock = (b: string) => {
    const lines = b.trim().split('\n').filter(Boolean)
    return lines.length > 0 && lines.every((line) => /^\s*\d+\.\s+/.test(line))
  }

  const mergedBlocks: string[] = []
  for (const block of rawBlocks) {
    const trimmed = block.trim()
    if (!trimmed) continue
    const prev = mergedBlocks[mergedBlocks.length - 1]
    if (prev && ((isUnorderedBlock(prev) && isUnorderedBlock(trimmed)) || (isOrderedBlock(prev) && isOrderedBlock(trimmed)))) {
      mergedBlocks[mergedBlocks.length - 1] = `${prev}\n${trimmed}`
    } else {
      mergedBlocks.push(trimmed)
    }
  }

  return (
    <div className="space-y-4">
      {mergedBlocks.map((text, idx) => {
        if (!text) return null
        if (text.startsWith('![') && text.includes('](')) {
          const match = text.match(/!\[(.*?)\]\((.*?)\)/)
          if (match) {
            return (
              <figure key={idx} className="my-4">
                <img src={match[2]} alt={match[1] || 'Article image'} className="w-full h-auto max-h-[380px] object-contain rounded-lg border border-slate-200 dark:border-neutral-700" />
                {match[1] && <figcaption className="mt-1.5 text-xs text-slate-500 text-center">{match[1]}</figcaption>}
              </figure>
            )
          }
        }
        if (text === '---') {
          return <hr key={idx} className="border-slate-200 dark:border-neutral-700 my-6" />
        }
        if (text.startsWith('## ')) {
          return <h2 key={idx} className="font-bold text-xl text-slate-900 dark:text-white mt-4 tracking-tight">{text.replace('## ', '')}</h2>
        }
        if (text.startsWith('### ')) {
          return <h3 key={idx} className="font-bold text-lg text-slate-900 dark:text-white mt-3 tracking-tight">{text.replace('### ', '')}</h3>
        }
        if (text.startsWith('> ')) {
          return (
            <blockquote key={idx} className="border-l-2 border-slate-900 dark:border-slate-300 pl-4 text-slate-700 dark:text-slate-300 my-2 font-medium">
              {renderInlineFormatting(text.replace(/^>\s?/gm, ''))}
            </blockquote>
          )
        }
        if (text.startsWith('```')) {
          return (
            <pre key={idx} className="bg-slate-900 text-slate-100 p-3 rounded-lg text-xs font-sans overflow-x-auto">
              {text.replace(/^```[^\n]*\n?|\n?```$/g, '')}
            </pre>
          )
        }
        if (text.split('\n').every((line) => /^\s*[-*]\s+/.test(line))) {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1.5 text-slate-700 dark:text-slate-300">
              {text.split('\n').map((line, li) => (
                <li key={li}>{renderInlineFormatting(line.trim().replace(/^[-*]\s+/, ''))}</li>
              ))}
            </ul>
          )
        }
        if (text.split('\n').every((line) => /^\s*\d+\.\s+/.test(line))) {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-1.5 text-slate-700 dark:text-slate-300">
              {text.split('\n').map((line, li) => (
                <li key={li}>{renderInlineFormatting(line.trim().replace(/^\d+\.\s+/, ''))}</li>
              ))}
            </ol>
          )
        }
        return <p key={idx} className="text-slate-700 dark:text-slate-300 leading-relaxed">{renderInlineFormatting(text)}</p>
      })}
    </div>
  )
}