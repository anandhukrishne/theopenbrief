'use client'

import { useId, useState } from 'react'
import { compressImageToDataUrlWebP } from '@/lib/imageCompressor'

interface Props {
  coverImageUrl?: string
  onUploadComplete: (url: string) => void
  onRemove?: () => void
  folder?: 'articles' | 'avatars'
  slug?: string
  compact?: boolean
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',')
  const mimeMatch = header?.match(/:(.*?);/)
  const mime = mimeMatch ? mimeMatch[1] : 'image/webp'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mime })
}

export default function WebPUploader({
  coverImageUrl,
  onUploadComplete,
  onRemove,
  folder = 'articles',
  slug = 'image',
  compact = false,
}: Props) {
  const inputId = useId()
  const replaceInputId = useId()
  const [statusLabel, setStatusLabel] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [fileSizeInfo, setFileSizeInfo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const processImage = async (file: File) => {
    setError(null)
    setStatusLabel('Compressing to WebP...')

    try {
      const { dataUrl, originalSizeKb, compressedSizeKb } = await compressImageToDataUrlWebP(
        file,
        folder === 'avatars' ? 600 : 1200,
        folder === 'avatars' ? 600 : 900,
        0.75
      )

      const reduction = Math.round((1 - compressedSizeKb / Math.max(originalSizeKb, 1)) * 100)
      setFileSizeInfo(`${originalSizeKb} KB → ${compressedSizeKb} KB WebP (-${reduction}%)`)

      setStatusLabel('Uploading to Supabase Storage...')
      const blob = dataUrlToBlob(dataUrl)
      const webpFile = new File([blob], `${slug || 'image'}.webp`, { type: 'image/webp' })

      const formData = new FormData()
      formData.append('file', webpFile)
      formData.append('folder', folder)
      formData.append('slug', slug || 'image')

      const res = await fetch('/api/cdn/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Failed to upload image to Supabase Storage.')
      }

      onUploadComplete(data.url)
    } catch (err: any) {
      setError(err.message || 'Image upload failed')
    } finally {
      setStatusLabel(null)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) await processImage(file)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith('image/')) {
      await processImage(file)
    }
  }

  const isBusy = Boolean(statusLabel)

  if (compact) {
    return (
      <div className="space-y-1.5 font-sans">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={coverImageUrl ? replaceInputId : inputId}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#262522] hover:bg-[#383632] dark:bg-[#EDE9DF] dark:hover:bg-[#E0DBD0] text-[#FAF7F2] dark:text-[#1E1D1B] cursor-pointer transition-colors shadow-xs"
          >
            <span>+</span>
            <span>{isBusy ? statusLabel : coverImageUrl ? 'Change Image' : 'Upload Image'}</span>
          </label>
          <input
            type="file"
            id={coverImageUrl ? replaceInputId : inputId}
            accept="image/*"
            onChange={handleFileChange}
            disabled={isBusy}
            className="hidden"
          />
          {coverImageUrl && onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              Remove Image
            </button>
          )}
        </div>
        {error && <p className="text-[11px] text-rose-600">{error}</p>}
      </div>
    )
  }

  return (
    <div className="space-y-3 font-sans">
      {coverImageUrl ? (
        <div className="relative group border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden bg-white dark:bg-[#181818] shadow-xs">
          <img
            src={coverImageUrl}
            alt="Cover preview"
            className="w-full aspect-[16/9] object-cover"
          />
          <div className="p-3 bg-white dark:bg-[#181818] border-t border-neutral-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="space-y-0.5">
              {fileSizeInfo && <p className="text-[11px] font-sans text-neutral-400">{fileSizeInfo}</p>}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor={replaceInputId}
                className="flex-1 sm:flex-none text-center px-3 py-2 sm:py-1 text-neutral-700 dark:text-neutral-200 hover:text-black dark:hover:text-white font-medium border border-neutral-200 dark:border-neutral-700 rounded-lg bg-neutral-50 dark:bg-neutral-800 cursor-pointer transition-colors"
              >
                {isBusy ? 'Uploading...' : 'Replace'}
              </label>
              <input
                type="file"
                id={replaceInputId}
                accept="image/*"
                onChange={handleFileChange}
                disabled={isBusy}
                className="hidden"
              />
              {onRemove && (
                <button
                  type="button"
                  onClick={onRemove}
                  disabled={isBusy}
                  className="flex-1 sm:flex-none text-center px-3 py-2 sm:py-1 text-neutral-700 dark:text-neutral-200 hover:text-black dark:hover:text-white font-medium border border-neutral-200 dark:border-neutral-700 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-5 sm:p-6 text-center transition-all ${
            dragOver ? 'border-neutral-900 dark:border-neutral-400 bg-neutral-100 dark:bg-neutral-800' : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#181818] hover:border-neutral-400 dark:hover:border-neutral-500'
          }`}
        >
          <input
            type="file"
            id={inputId}
            accept="image/*"
            onChange={handleFileChange}
            disabled={isBusy}
            className="hidden"
          />
          <label htmlFor={inputId} className="cursor-pointer block space-y-2">
            <div className="mx-auto w-10 h-10 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-300 text-lg">
              {isBusy ? (
                <svg className="w-5 h-5 animate-spin fill-current" viewBox="0 0 24 24">
                  <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/>
                </svg>
              ) : (
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
                </svg>
              )}
            </div>
            <div className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              {statusLabel || 'Tap to Upload Image (WebP)'}
            </div>
          </label>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          <strong>Upload Error:</strong> {error}
        </div>
      )}
    </div>
  )
}
