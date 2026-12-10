'use client'

import { useState } from 'react'
import { Article } from '@/lib/api'
import SectionTrioRow, { TrioPattern } from '@/components/SectionTrioRow'

const TRIO_PATTERNS: TrioPattern[] = ['big-center', 'big-left', 'big-right']
const CHUNKS_PER_PAGE = 2

export default function SectionArticleFeed({ chunks }: { chunks: Article[][] }) {
  const [visibleChunks, setVisibleChunks] = useState(CHUNKS_PER_PAGE)

  if (!chunks || chunks.length === 0) return null

  const shownChunks = chunks.slice(0, visibleChunks)
  const remainingCount = chunks.slice(visibleChunks).reduce((acc, c) => acc + c.length, 0)

  return (
    <>
      {shownChunks.map((chunk, idx) => (
        <SectionTrioRow
          key={idx}
          articles={chunk}
          pattern={TRIO_PATTERNS[idx % TRIO_PATTERNS.length]}
        />
      ))}

      {remainingCount > 0 && (
        <div className="pt-6 pb-2 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleChunks((prev) => prev + CHUNKS_PER_PAGE)}
            className="px-6 py-2.5 text-xs font-sans font-bold uppercase tracking-wider rounded-full border border-[#B08938]/60 dark:border-[#B08938]/45 bg-[#F2ECE1] dark:bg-[#16201C] text-[#1A1916] dark:text-[#F3EFE6] hover:border-[#9B1C1C] dark:hover:border-[#E06C6C] hover:text-[#9B1C1C] dark:hover:text-[#E06C6C] transition-colors cursor-pointer"
          >
            Load More +
          </button>
        </div>
      )}
    </>
  )
}
