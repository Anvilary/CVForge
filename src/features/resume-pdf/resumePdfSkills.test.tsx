import { pdf } from '@react-pdf/renderer'
import { describe, expect, it } from 'vitest'
import { defaultCVState } from '@/features/cv/model/defaults'
import { type CVState } from '@/features/cv/model/types'
import { PreviewEngine } from '@/features/builder/preview/previewEngine'
import { FakeCanvases, FakeClock, FakeGenerator, FakeRasterizer } from '@/features/builder/preview/testing/fakes'
import { ResumePdfDocument } from './ResumePdfDocument'
import { hasPdfSkills } from './ResumePdfSkills'

async function extractPdfLines(state: CVState): Promise<string[]> {
  const blob = await pdf(<ResumePdfDocument state={state} />).toBlob()
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = pdfjs.getDocument({ data: bytes, verbosity: 0 })
  const document = await task.promise
  const items: string[] = []
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber)
    const content = await page.getTextContent()
    for (const item of content.items) {
      if ('str' in item && item.str.trim()) items.push(item.str)
    }
  }
  await task.destroy()
  return items
}

function makeState(skillsPatch: Partial<CVState['resume']['skills']>): CVState {
  const state = JSON.parse(JSON.stringify(defaultCVState)) as CVState
  state.resume.profile.name = 'Ada Lovelace'
  state.resume.skills = { ...state.resume.skills, ...skillsPatch }
  return state
}

describe('ResumePdfSkills rendering and preview invalidation', () => {
  it('renders featured, technical, and ways of working rows and omits blank values', async () => {
    const state = makeState({
      featuredWithRating: [{ skill: 'Systems Design', rating: 5 }, { skill: '   ', rating: 0 }],
      technical: ['TypeScript', '', 'PostgreSQL'],
      soft: ['Clear communication', '  ', 'Mentoring'],
    })

    expect(hasPdfSkills(state.resume.skills)).toBe(true)
    const text = (await extractPdfLines(state)).join(' ')
    expect(text).toContain('Technical Skills:')
    expect(text).toContain('Systems Design, TypeScript, PostgreSQL')
    expect(text).toContain('Ways of Working:')
    expect(text).toContain('Clear communication, Mentoring')
  })

  it('renders Ways of Working even when technical and featured skills are empty', async () => {
    const state = makeState({
      featuredWithRating: [],
      technical: [],
      soft: ['Async collaboration', 'Technical mentoring'],
    })

    expect(hasPdfSkills(state.resume.skills)).toBe(true)
    const text = (await extractPdfLines(state)).join(' ')
    expect(text).not.toContain('Technical Skills:')
    expect(text).toContain('Ways of Working:')
    expect(text).toContain('Async collaboration, Technical mentoring')
  })

  it('hides the Skills section when visibleSections.skills is false or all skills are empty', async () => {
    const emptySkills = makeState({ featured: [], featuredWithRating: [], technical: ['  '], soft: [''] })
    expect(hasPdfSkills(emptySkills.resume.skills)).toBe(false)
    const emptyText = (await extractPdfLines(emptySkills)).join(' ')
    expect(emptyText).not.toContain('Technical Skills:')
    expect(emptyText).not.toContain('Ways of Working:')

    const hiddenSkills = makeState({ technical: ['Rust'], soft: ['Mentoring'] })
    hiddenSkills.settings.visibleSections.skills = false
    const hiddenText = (await extractPdfLines(hiddenSkills)).join(' ')
    expect(hiddenText).not.toContain('Rust')
    expect(hiddenText).not.toContain('Mentoring')
  })

  it('triggers new preview revisions whenever technical, soft, or featured skills change', async () => {
    const clock = new FakeClock()
    const generator = new FakeGenerator()
    const rasterizer = new FakeRasterizer()
    const canvases = new FakeCanvases()
    const engine = new PreviewEngine({ generator, rasterizer, canvases, clock })
    engine.setScale(1)

    const initial = makeState({ technical: ['TypeScript'], soft: ['Mentoring'] })
    engine.submit(initial)
    await generator.finish(['page-1'])
    expect(engine.getView().displayedRevision).toBe(1)

    const updatedSoft = makeState({ technical: ['TypeScript'], soft: ['Mentoring', 'Code review'] })
    engine.submit(updatedSoft)
    await clock.advance(500)
    expect(generator.calls).toHaveLength(2)
    await generator.finish(['page-1-soft'])
    expect(engine.getView().displayedRevision).toBe(2)

    const updatedTech = makeState({ technical: ['TypeScript', 'Go'], soft: ['Mentoring', 'Code review'] })
    engine.submit(updatedTech)
    await clock.advance(500)
    expect(generator.calls).toHaveLength(3)
    await generator.finish(['page-1-tech'])
    expect(engine.getView().displayedRevision).toBe(3)
  })
})
