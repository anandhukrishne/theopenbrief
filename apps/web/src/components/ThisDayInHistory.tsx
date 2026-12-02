'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { HistoryEntry } from '@/lib/api'
import ShareButton from '@/components/ShareButton'
import CoverImage from '@/components/CoverImage'

function renderInlineFormatting(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|\[[^\]]+\]\([^)]+\))/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-neutral-900 dark:text-neutral-100">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      )
    }
    if (part.startsWith('~~') && part.endsWith('~~')) {
      return (
        <del key={i} className="line-through text-neutral-400">
          {part.slice(2, -2)}
        </del>
      )
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-red-600 dark:text-red-400 font-medium"
        >
          {linkMatch[1]}
        </a>
      )
    }
    return part
  })
}

export function renderCaption(raw: string) {
  // Safely parse <a href="...">label</a> or Markdown [label](url) without dangerouslySetInnerHTML
  const tokenRegex = /(<a\s+[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>|\[([^\]]+)\]\(([^)]+)\))/gi
  const nodes: React.ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = tokenRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(raw.slice(lastIndex, match.index))
    }
    const href = match[2] || match[5]
    const label = (match[3] || match[4] || '').replace(/<[^>]+>/g, '')
    if (href && /^https?:\/\//i.test(href)) {
      nodes.push(
        <a
          key={match.index}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-red-600 dark:hover:text-red-400 transition-colors"
        >
          {label || href}
        </a>
      )
    } else {
      nodes.push(label)
    }
    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < raw.length) {
    nodes.push(raw.slice(lastIndex))
  }

  return nodes.length > 0 ? nodes : raw
}

export function renderHistoryBody(rawContent: string) {
  const normalized = rawContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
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

  return mergedBlocks.map((trimmed, idx) => {
    if (trimmed.startsWith('## ')) {
      return (
        <h2 key={idx} className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-100 mt-8 mb-3 tracking-tight">
          {trimmed.replace(/^##\s+/, '')}
        </h2>
      )
    }
    if (trimmed.startsWith('### ')) {
      return (
        <h3 key={idx} className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 mt-6 mb-2.5 tracking-tight">
          {trimmed.replace(/^###\s+/, '')}
        </h3>
      )
    }
    if (trimmed.startsWith('> ')) {
      const quoteText = trimmed
        .split('\n')
        .map((l) => l.replace(/^>\s?/, ''))
        .join(' ')
      return (
        <blockquote
          key={idx}
          className="text-lg sm:text-xl font-serif italic border-l-2 border-red-600 dark:border-red-400 pl-5 my-6 text-neutral-800 dark:text-neutral-200 font-medium"
        >
          {renderInlineFormatting(quoteText)}
        </blockquote>
      )
    }
    const lines = trimmed.split('\n')
    if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
      return (
        <ul key={idx} className="my-5 space-y-2 list-disc list-outside pl-6 text-base sm:text-lg">
          {lines.map((line, li) => (
            <li key={li} className="leading-relaxed">
              {renderInlineFormatting(line.replace(/^\s*[-*]\s+/, ''))}
            </li>
          ))}
        </ul>
      )
    }
    if (lines.every((line) => /^\s*\d+\.\s+/.test(line))) {
      return (
        <ol key={idx} className="my-5 space-y-2 list-decimal list-outside pl-6 text-base sm:text-lg">
          {lines.map((line, li) => (
            <li key={li} className="leading-relaxed">
              {renderInlineFormatting(line.replace(/^\s*\d+\.\s+/, ''))}
            </li>
          ))}
        </ol>
      )
    }
    return (
      <p key={idx} className="leading-[1.8] sm:leading-[1.9] text-base sm:text-lg text-neutral-800 dark:text-neutral-200">
        {renderInlineFormatting(trimmed)}
      </p>
    )
  })
}

export default function ThisDayInHistory({ entry }: { entry: HistoryEntry | null }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!entry) return null

  return (
    <>
      {/* ── Compact Homepage Trigger Card (matches Top Picks aesthetic) ── */}
      <div className="pt-4 mt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-xs font-sans font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
            This Day in History
          </h2>
          {entry.yearLabel && (
            <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
              {entry.yearLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group w-full text-left flex gap-3.5 items-start py-1 cursor-pointer"
        >
          {entry.imageUrl && (
            <div className="w-24 sm:w-28 aspect-[4/3] shrink-0 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
              <CoverImage
                src={entry.imageUrl}
                alt={entry.title}
                monogramSize="sm"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              />
            </div>
          )}

          <div className="flex-1 min-w-0 space-y-1">
            <h3 className="text-sm sm:text-base font-bold leading-snug text-neutral-900 dark:text-neutral-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2">
              {entry.title}
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-snug line-clamp-2">
              {entry.summary}
            </p>
            <span className="inline-block text-[11px] font-sans font-semibold text-red-600 dark:text-red-400 pt-0.5 group-hover:underline">
              Open article →
            </span>
          </div>
        </button>
      </div>

      {/* ── Pop-up Article Card (fixed header + scrollable body) ── */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={entry.title}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs px-0 sm:px-6 flex items-stretch justify-center"
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-7xl h-full max-h-screen flex flex-col bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 border-x border-neutral-200 dark:border-neutral-800 shadow-2xl"
          >
            {/* Fixed Modal Header */}
            <div className="shrink-0 flex items-center justify-between gap-4 px-5 sm:px-8 py-3.5 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] z-30">
              <div className="flex items-center gap-2 font-sans text-xs uppercase tracking-wider font-bold text-red-600 dark:text-red-400">
                <span>This Day in History</span>
                {entry.yearLabel && (
                  <>
                    <span className="text-neutral-400">/</span>
                    <span className="text-neutral-600 dark:text-neutral-300">{entry.yearLabel}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <ShareButton
                  title={entry.title}
                  slug={entry.slug}
                  excerpt={entry.summary}
                  placement="bottom"
                  url={
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/history/${entry.slug}`
                      : `https://theopenbrief.app/history/${entry.slug}`
                  }
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:border-neutral-400 transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Scrollable Article Content */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 sm:py-8">
              <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.1] text-neutral-900 dark:text-neutral-50 tracking-tight mb-3">
                {entry.title}
              </h1>

              {entry.summary && (
                <p className="text-lg sm:text-xl text-neutral-600 dark:text-neutral-300 font-serif italic leading-relaxed mb-5 border-l-2 border-red-600 dark:border-red-400 pl-4">
                  {entry.summary}
                </p>
              )}

              {entry.imageUrl && (
                <figure className="mb-6 w-full">
                  <div className="aspect-[16/9] w-full overflow-hidden rounded-sm border border-neutral-200 dark:border-neutral-800">
                    <img
                      src={entry.imageUrl}
                      alt={entry.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {entry.imageCaption && (
                    <figcaption className="mt-2 text-xs font-sans text-neutral-500 dark:text-neutral-400 text-center font-medium">
                      {renderCaption(entry.imageCaption)}
                    </figcaption>
                  )}
                </figure>
              )}

              {entry.content && (
                <div className="text-neutral-800 dark:text-neutral-200 leading-[1.8] sm:leading-[1.9] text-base sm:text-lg space-y-5">
                  {renderHistoryBody(entry.content)}
                </div>
              )}

              {entry.linkUrl && (
                <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
                  <span className="text-xs font-sans uppercase tracking-wider text-neutral-400 font-semibold">
                    Reference
                  </span>
                  {entry.linkUrl.startsWith('/') ? (
                    <Link
                      href={entry.linkUrl}
                      onClick={() => setOpen(false)}
                      className="text-xs font-sans font-bold text-red-600 dark:text-red-400 hover:underline"
                    >
                      Read Full Dispatch →
                    </Link>
                  ) : (
                    <a
                      href={entry.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-sans font-bold text-red-600 dark:text-red-400 hover:underline"
                    >
                      Open Reference ↗
                    </a>
                  )}
                </div>
              )}
            </div>
          </article>
        </div>
      )}
    </>
  )
}
