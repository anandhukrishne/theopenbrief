import React from 'react'

export function renderInlineFormatting(text: string): (string | React.ReactNode)[] {
  const unescaped = text.replace(/\\([[\]*_`])/g, '$1')
  const regex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g
  const parts = unescaped.split(regex)

  return parts.map((part, i) => {
    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (m) {
        const href = m[2].trim()
        const isHttp = href.startsWith('http://') || href.startsWith('https://')
        return (
          <a
            key={i}
            href={href}
            target={isHttp ? '_blank' : undefined}
            rel={isHttp ? 'noopener noreferrer' : undefined}
            className="text-[#9B1C1C] dark:text-[#E06C6C] hover:underline font-medium"
          >
            {m[1]}
          </a>
        )
      }
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={i} className="font-bold text-neutral-900 dark:text-[#F3EFE6]">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 3) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      )
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-white dark:bg-[#16201C] text-xs sm:text-sm font-mono text-neutral-900 dark:text-[#F3EFE6]">
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

export function renderMarkdownContent(rawContent: string) {
  if (!rawContent || !rawContent.trim()) {
    return (
      <p className="text-base text-neutral-500 dark:text-[#F3EFE6]/60 italic">
        Full dispatch text is being prepared by the editorial desk.
      </p>
    )
  }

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

  return mergedBlocks.map((trimmed, blockIndex) => {
    if (!trimmed) return null

    if (trimmed.startsWith('![') && trimmed.includes('](')) {
      const match = trimmed.match(/!\[(.*?)\]\((.*?)\)/)
      if (match) {
        const caption = match[1]
        const imgUrl = match[2]
        return (
          <figure key={blockIndex} className="my-8 w-full">
            <div className="overflow-hidden rounded-sm border border-[#B08938]/45 dark:border-[#B08938]/35">
              <img src={imgUrl} alt={caption || 'Article image'} className="w-full h-auto object-cover" />
            </div>
            {caption && (
              <figcaption className="mt-2 text-xs font-sans text-neutral-500 dark:text-[#F3EFE6]/60 text-center font-medium">
                {caption}
              </figcaption>
            )}
          </figure>
        )
      }
    }

    if (trimmed.startsWith('```')) {
      const codeText = trimmed.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '')
      return (
        <pre key={blockIndex} className="bg-[#16201C] dark:bg-[#0B110E] text-[#F3EFE6] p-4 rounded text-xs font-mono overflow-x-auto my-6 border border-neutral-200">
          <code>{codeText}</code>
        </pre>
      )
    }

    if (trimmed.startsWith('# ')) {
      return (
        <h2 key={blockIndex} className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-[#F3EFE6] mt-10 mb-4 tracking-tight">
          {trimmed.replace(/^#\s+/, '')}
        </h2>
      )
    }
    if (trimmed.startsWith('## ')) {
      return (
        <h2 key={blockIndex} className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-[#F3EFE6] mt-10 mb-4 tracking-tight">
          {trimmed.replace(/^##\s+/, '')}
        </h2>
      )
    }
    if (trimmed.startsWith('### ')) {
      return (
        <h3 key={blockIndex} className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-[#F3EFE6] mt-8 mb-3 tracking-tight">
          {trimmed.replace(/^###\s+/, '')}
        </h3>
      )
    }

    if (trimmed.startsWith('> ')) {
      const quoteText = trimmed.split('\n').map((l) => l.replace(/^>\s?/, '')).join(' ')
      return (
        <blockquote key={blockIndex} className="text-xl sm:text-2xl font-serif italic border-l-2 border-[#9B1C1C] dark:border-[#E06C6C] pl-6 my-8 text-neutral-900/90 dark:text-[#F3EFE6]/90 font-medium">
          {renderInlineFormatting(quoteText)}
        </blockquote>
      )
    }

    const lines = trimmed.split('\n')
    if (lines.length > 0 && lines.every((line) => /^\s*[-*]\s+/.test(line))) {
      return (
        <ul key={blockIndex} className="my-6 space-y-2 list-disc list-outside pl-6 text-base sm:text-lg">
          {lines.map((line, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineFormatting(line.replace(/^\s*[-*]\s+/, ''))}
            </li>
          ))}
        </ul>
      )
    }

    if (lines.length > 0 && lines.every((line) => /^\s*\d+\.\s+/.test(line))) {
      return (
        <ol key={blockIndex} className="my-6 space-y-2 list-decimal list-outside pl-6 text-base sm:text-lg">
          {lines.map((line, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineFormatting(line.replace(/^\s*\d+\.\s+/, ''))}
            </li>
          ))}
        </ol>
      )
    }

    return (
      <p key={blockIndex} className="leading-[1.8] sm:leading-[1.9] text-base sm:text-lg text-neutral-900/90 dark:text-[#F3EFE6]/90">
        {renderInlineFormatting(trimmed)}
      </p>
    )
  })
}
