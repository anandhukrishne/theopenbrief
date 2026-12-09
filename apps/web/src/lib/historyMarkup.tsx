import React from 'react'

export function renderInlineFormatting(text: string) {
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
          className="underline text-[#9B1C1C] dark:text-[#E06C6C] font-medium"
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
          className="underline hover:text-[#9B1C1C] dark:hover:text-red-400 transition-colors"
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
          className="text-lg sm:text-xl font-serif italic border-l-2 border-[#9B1C1C] dark:border-[#E06C6C] pl-5 my-6 text-neutral-800 dark:text-neutral-200 font-medium"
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
