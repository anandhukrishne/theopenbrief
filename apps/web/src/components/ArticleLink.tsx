'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { Article } from '@/lib/api'
import { useArticleModal } from '@/components/ArticleModalProvider'

interface ArticleLinkProps {
  article: Article
  className?: string
  prefetch?: boolean
  children: ReactNode
}

export default function ArticleLink({
  article,
  className,
  prefetch = false,
  children,
}: ArticleLinkProps) {
  const { openArticle } = useArticleModal()

  return (
    <Link
      href={`/articles/${article.slug}`}
      prefetch={prefetch}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return
        }
        e.preventDefault()
        openArticle(article)
      }}
    >
      {children}
    </Link>
  )
}
