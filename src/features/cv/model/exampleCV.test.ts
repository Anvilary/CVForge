import { describe, expect, it } from 'vitest'
import { extractPdfjsText, renderResumePdf } from '@/features/resume-pdf/testing/renderPdfText'
import { scoreCV } from '@/features/scoring/scoreCV'
import { createExampleCV } from './exampleCV'
import { parseCVState } from './parse'

describe('createExampleCV', () => {
  it('passes schema validation, scores strongly, and exports as a clean 1-page PDF', async () => {
    const example = createExampleCV()
    const parsed = parseCVState(example)
    expect(parsed).not.toBeNull()

    const score = scoreCV(parsed!)
    expect(score.score).toBeGreaterThanOrEqual(95)

    const dimensionScore = (id: string) => score.dimensions.find((d) => d.id === id)?.score ?? 0
    expect(dimensionScore('completeness')).toBe(100)
    expect(dimensionScore('structure')).toBe(100)
    expect(dimensionScore('clarity')).toBe(100)
    expect(dimensionScore('ats-compatibility')).toBe(100)

    const extraction = await extractPdfjsText(await renderResumePdf(parsed!))
    expect(extraction.pageLines).toHaveLength(1)

    const fullText = extraction.lines.join(' ')
    for (const heading of ['WORK EXPERIENCE', 'PROJECTS', 'SKILLS', 'EDUCATION', 'LANGUAGES']) {
      expect(extraction.lines.filter((line) => line === heading)).toHaveLength(1)
    }
    expect(fullText).toContain('Clara Mendes')
    expect(fullText).toContain('Tagus Systems')
    expect(fullText).toContain('claramendes.dev')
    expect(fullText).toContain('pg-migcheck')
  })
})
