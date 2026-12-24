'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useDevicePixelRatio } from '@/features/builder/workbench/useDevicePixelRatio'
import { useZoomControl } from '@/features/builder/workbench/useZoomControl'
import { PreviewDock } from '@/features/builder/workbench/PreviewDock'
import { Icon } from '@/shared/components/ui/Icon'
import { PreviewCanvas } from '@/shared/components/workbench/PreviewCanvas'
import { type ParserDocument } from '../upload/parserTypes'
import { useSourcePdfPreview } from './useSourcePdfPreview'

const DEFAULT_A4_WIDTH = 595.28
const MAX_RENDER_SCALE = 4
const WIDE_SIDE_PADDING = 20

export function SourcePdfPreview({ document }: { document: ParserDocument | null }) {
  if (!document?.pdfBytes) return <EmptySourcePreview />

  return <CanvasSourcePreview fileName={document.fileName} pdfBytes={document.pdfBytes} />
}

function CanvasSourcePreview({ fileName, pdfBytes }: { fileName: string; pdfBytes: Uint8Array }) {
  const [firstPageWidth, setFirstPageWidth] = useState<number | null>(null)
  const { zoom, fitMode, zoomOut, zoomIn, fit, reportContainerWidth } = useZoomControl(firstPageWidth, DEFAULT_A4_WIDTH)
  const containerWidth = useContainerWidth(reportContainerWidth)
  const dpr = useDevicePixelRatio()
  const renderScale = containerWidth.value > 0 ? Math.min(zoom * dpr, MAX_RENDER_SCALE) : 0
  const { pages, canvasAt, isLoading, error } = useSourcePdfPreview(pdfBytes, renderScale)

  useEffect(() => {
    setFirstPageWidth(pages[0]?.width ?? null)
  }, [pages])

  const hasPages = pages.length > 0
  const visualPageWidth = hasPages ? pages[0].width * zoom : 0
  const isWider = hasPages && containerWidth.value > 0 && visualPageWidth > containerWidth.value + 0.5

  return (
    <PreviewCanvas>
      <div
        ref={containerWidth.ref}
        className={hasPages ? 'w-full min-w-0' : 'w-full min-w-0 h-full'}
      >
        {error && (
          <div className="flex h-full items-center justify-center p-6 text-center">
            <div className="max-w-xs space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/20 bg-amber-400/5">
                <Icon name="file-text" size={18} className="text-amber-200" />
              </div>
              <h2 className="text-sm font-semibold text-ink">Source preview unavailable</h2>
              <p className="text-xs leading-relaxed text-ink-3" role="alert">
                {error}
              </p>
            </div>
          </div>
        )}
        {!error && !hasPages && (
          <div className="flex h-full items-center justify-center p-6 text-center" role="status" aria-live="polite">
            <div className="max-w-xs space-y-3">
              <Icon name="activity" size={18} className="mx-auto animate-spin text-ember" />
              <p className="text-xs text-ink-3">
                {isLoading ? 'Rendering source PDF locally…' : 'Preparing source PDF preview…'}
              </p>
            </div>
          </div>
        )}
        {!error && hasPages && (
          <>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                paddingBottom: '76px',
                alignItems: isWider ? 'flex-start' : 'center',
                paddingLeft: isWider ? WIDE_SIDE_PADDING : 0,
                paddingRight: isWider ? WIDE_SIDE_PADDING : 0,
              }}
            >
              {pages.map((page, index) => (
                <SourcePreviewPage
                  key={index}
                  canvas={canvasAt(index)}
                  width={page.width * zoom}
                  height={page.height * zoom}
                />
              ))}
            </div>
            <PreviewDock
              label="Source PDF preview controls"
              pageCount={pages.length}
              actionSlot={(
                <span
                  className="hidden sm:inline-flex items-center text-[10px] font-mono text-ink-3 px-2 max-w-[160px] truncate"
                  title={fileName}
                >
                  {fileName}
                </span>
              )}
              zoom={zoom}
              fitMode={fitMode}
              onZoomOut={zoomOut}
              onZoomIn={zoomIn}
              onFit={fit}
            />
          </>
        )}
      </div>
    </PreviewCanvas>
  )
}

function SourcePreviewPage({ canvas, width, height }: { canvas: HTMLCanvasElement; width: number; height: number }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return
    host.appendChild(canvas)
    return () => {
      if (canvas.parentNode === host) host.removeChild(canvas)
    }
  }, [canvas])

  return (
    <div
      className="relative bg-white border border-border shadow-lg rounded-sm overflow-hidden flex-shrink-0"
      style={{ width, height }}
      data-source-preview-page
    >
      <div ref={hostRef} className="w-full h-full" />
    </div>
  )
}

function useContainerWidth(onWidth: (width: number) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const report = () => {
      const width = el.offsetWidth
      setValue(width)
      onWidth(width)
    }
    report()
    const observer = new ResizeObserver(report)
    observer.observe(el)
    return () => observer.disconnect()
  }, [onWidth])

  return { ref, value }
}

function EmptySourcePreview() {
  return (
    <PreviewCanvas>
      <div className="flex h-full items-center justify-center p-6 text-center opacity-70 sm:p-10 lg:p-32">
        <div className="max-w-xs space-y-4 sm:space-y-6">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-border bg-bg-2 shadow-sm sm:h-36 sm:w-36 lg:h-48 lg:w-48">
            <Icon name="device" size={20} className="text-ink-4" />
          </div>
          <div className="space-y-3 sm:space-y-4">
            <h2 className="text-sm font-semibold text-ink">Source Viewer</h2>
            <p className="text-xs leading-relaxed text-ink-3">
              Upload a PDF to preview the source file locally.
            </p>
          </div>
        </div>
      </div>
    </PreviewCanvas>
  )
}
