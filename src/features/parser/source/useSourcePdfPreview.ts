'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { PageCanvasElements } from '@/features/builder/preview/pageCanvasStore'
import { PdfJsRasterizer } from '@/features/builder/preview/pdfRasterizer'
import { type PageGeometry, type RasterDocument } from '@/features/builder/preview/previewTypes'

export function useSourcePdfPreview(pdfBytes: Uint8Array | undefined, renderScale: number) {
  const [{ rasterizer, canvases }] = useState(() => ({
    rasterizer: new PdfJsRasterizer(),
    canvases: new PageCanvasElements(),
  }))
  const documentRef = useRef<RasterDocument | null>(null)
  const [docVersion, setDocVersion] = useState(0)
  const [pages, setPages] = useState<readonly PageGeometry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => {
    documentRef.current?.destroy()
    documentRef.current = null
    canvases.clear()
    rasterizer.dispose()
  }, [rasterizer, canvases])

  useEffect(() => {
    let cancelled = false

    documentRef.current?.destroy()
    documentRef.current = null
    canvases.clear()
    setPages([])
    setError('')

    if (!pdfBytes) {
      setIsLoading(false)
      rasterizer.dispose()
      return
    }

    setIsLoading(true)
    rasterizer.open(pdfBytes)
      .then((opened) => {
        if (cancelled) {
          opened.destroy()
          return
        }
        documentRef.current = opened
        canvases.resize(opened.pages.length)
        setPages(opened.pages)
        setDocVersion((version) => version + 1)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Unable to preview this PDF locally.')
        setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [pdfBytes, rasterizer, canvases])

  useEffect(() => {
    const activeDocument = documentRef.current
    if (!activeDocument || activeDocument.destroyed || renderScale <= 0) return

    const controller = new AbortController()
    let stopped = false

    async function paintAllPages(doc: RasterDocument) {
      try {
        for (let index = 0; index < doc.pages.length; index += 1) {
          if (stopped || controller.signal.aborted || doc.destroyed) return
          const bitmap = await doc.renderPage(index, renderScale, controller.signal)
          if (stopped || controller.signal.aborted || doc.destroyed) {
            bitmap.close()
            return
          }
          canvases.paint(index, bitmap)
        }
        if (!stopped && !controller.signal.aborted) {
          setIsLoading(false)
          setError('')
        }
      } catch (err) {
        if (stopped || controller.signal.aborted || doc.destroyed) return
        setError(err instanceof Error ? err.message : 'Unable to render PDF pages locally.')
        setIsLoading(false)
      }
    }

    void paintAllPages(activeDocument)

    return () => {
      stopped = true
      controller.abort()
    }
  }, [docVersion, renderScale, canvases])

  const canvasAt = useCallback((index: number) => canvases.canvasAt(index), [canvases])

  return { pages, canvasAt, isLoading, error }
}
