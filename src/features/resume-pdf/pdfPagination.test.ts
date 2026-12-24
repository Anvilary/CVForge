import { describe, expect, it } from 'vitest'
import { defaultSettings } from '@/features/cv/model/defaults'
import { parseCVState } from '@/features/cv/model/parse'
import { createResumePdfStyles } from './resumePdfStyles'
import { extractPdfjsText, renderResumePdf } from './testing/renderPdfText'

const SECTION_HEADINGS = new Set([
  'WORK EXPERIENCE',
  'EDUCATION',
  'PROJECTS',
  'SKILLS',
  'LANGUAGES',
  'PUBLICATIONS',
])

function buildBoundaryState(documentSize: 'A4' | 'Letter', workCount: number, extraBullets: number) {
  const state = parseCVState({
    schemaVersion: '1.0.0',
    updatedAt: '2026-12-24T02:00:00.000Z',
    resume: {
      profile: {
        name: 'Alex Rivera',
        email: 'alex@example.org',
        phone: '+44 7700 900123',
        location: '',
        website: '',
        github: '',
        linkedin: '',
        summary: 'Systems engineer focused on reliable backend platforms and clear technical documentation.',
      },
      workExperience: Array.from({ length: workCount }, (_, i) => ({
        id: `w${i}`,
        company: `Example Corporation ${i + 1}`,
        role: i === 2
          ? 'Principal Distributed Systems & Platform Infrastructure Engineer'
          : `Senior Software Engineer ${i + 1}`,
        location: 'London, UK',
        startDate: '2020-01',
        endDate: '2023-06',
        isCurrent: false,
        bullets: [
          'Reduced API p99 latency by 38% across 500k daily requests by redesigning query plans and connection pooling.',
          'Led cross-functional reliability review that cut production incidents by 45% over two quarters.',
          'Automated release verification pipelines with deterministic integration tests and rollback safeguards.',
          ...(i === 0
            ? Array.from(
                { length: extraBullets },
                (_, b) => `Additional achievement bullet ${b + 1} measuring throughput improvements across distributed workers.`,
              )
            : []),
        ],
      })),
      education: [{
        id: 'e1',
        school: 'University of Bristol',
        degree: 'BSc Computer Science',
        location: 'Bristol, UK',
        startDate: '2015-09',
        endDate: '2018-06',
        details: ['First Class Honours, distributed systems track.'],
      }],
      projects: [],
      skills: { featured: [], featuredWithRating: [], technical: ['Go', 'TypeScript', 'PostgreSQL', 'Docker'], soft: [] },
      languages: [{ id: 'l1', name: 'English', proficiency: 'Native' }],
      customSections: [],
    },
    settings: {
      documentSize,
      localePreset: 'EU',
      themeColor: '#2c1f19',
      fontFamily: 'Lexend',
      fontSize: 11,
      nameFontSize: 18,
      sectionHeadingSize: 11,
      lineHeight: 1.5,
      sectionSpacing: 20,
      profileSpacing: 10,
      entrySpacing: 10,
      sectionOrder: ['workExperience', 'education', 'projects', 'skills', 'languages', 'customSections'],
      visibleSections: { workExperience: true, education: true, projects: true, skills: true, languages: true, customSections: false },
      bulletVisibility: { workExperience: true, education: true, projects: true, customSections: true },
      sectionTitles: {
        workExperience: 'Work Experience',
        education: 'Education',
        projects: 'Projects',
        skills: 'Skills',
        languages: 'Languages',
        customSections: 'Publications',
      },
      descriptionMode: { workExperience: 'bullets', education: 'bullets', projects: 'bullets', customSections: 'bullets' },
      languageLayout: 'inline',
    },
  })
  if (!state) throw new Error('Boundary fixture state failed schema validation.')
  return state
}

describe('PDF pagination and entry alignment', () => {
  it('top-aligns entry dates with wrapped titles', () => {
    const styles = createResumePdfStyles(defaultSettings)
    expect(styles.entryRow.alignItems).toBe('flex-start')
  })

  it.each([
    { size: 'A4' as const, workCount: 5, extraBullets: 0 },
    { size: 'A4' as const, workCount: 5, extraBullets: 2 },
    { size: 'A4' as const, workCount: 5, extraBullets: 4 },
    { size: 'Letter' as const, workCount: 4, extraBullets: 2 },
    { size: 'Letter' as const, workCount: 5, extraBullets: 0 },
    { size: 'Letter' as const, workCount: 5, extraBullets: 2 },
  ])('never orphans a section heading or entry header ($size, $workCount jobs, $extraBullets extra bullets)', async ({ size, workCount, extraBullets }) => {
    const { pageLines } = await extractPdfjsText(await renderResumePdf(buildBoundaryState(size, workCount, extraBullets)))
    expect(pageLines.length).toBeGreaterThanOrEqual(2)

    for (let pageIndex = 0; pageIndex < pageLines.length - 1; pageIndex += 1) {
      const current = pageLines[pageIndex]
      const next = pageLines[pageIndex + 1]
      const lastLine = current[current.length - 1]
      expect(SECTION_HEADINGS.has(lastLine), `orphaned heading "${lastLine}" on page ${pageIndex + 1} (prev: ${JSON.stringify(current.slice(-3))}, next: ${JSON.stringify(next.slice(0, 3))})`).toBe(false)

      // An entry header ends with its location line right before bullets on the next page.
      if (next[0]?.startsWith('\u2022')) {
        const trailingIsHeader = current.some((line) => line === lastLine) && (
          lastLine === 'London, UK' || lastLine === 'Bristol, UK'
        )
        expect(trailingIsHeader, `orphaned entry header ending with "${lastLine}" on page ${pageIndex + 1}`).toBe(false)
      }
    }
  })

  it.each([
    { headerStyle: 'accent' as const, headerAlignment: 'left' as const, pageMarginX: 30, pageMarginY: 24 },
    { headerStyle: 'rule' as const, headerAlignment: 'center' as const, pageMarginX: 50, pageMarginY: 34 },
    { headerStyle: 'minimal' as const, headerAlignment: 'left' as const, pageMarginX: 60, pageMarginY: 48 },
    { headerStyle: 'minimal' as const, headerAlignment: 'center' as const, pageMarginX: 30, pageMarginY: 24 },
  ])('keeps headings intact, text within margins, and zero orphans ($headerStyle, $headerAlignment, $pageMarginX/$pageMarginY)', async ({ headerStyle, headerAlignment, pageMarginX, pageMarginY }) => {
    const state = buildBoundaryState('A4', 5, 2)
    state.settings.sectionHeaderStyle = headerStyle
    state.settings.headerAlignment = headerAlignment
    state.settings.pageMarginX = pageMarginX
    state.settings.pageMarginY = pageMarginY

    const { lines, pageLines, minLeft, maxRight, pageWidth } = await extractPdfjsText(await renderResumePdf(state))
    for (const heading of ['WORK EXPERIENCE', 'EDUCATION', 'SKILLS', 'LANGUAGES']) {
      expect(lines.filter((line) => line === heading)).toHaveLength(1)
    }
    expect(minLeft).toBeGreaterThanOrEqual(pageMarginX - 1)
    expect(maxRight).toBeLessThanOrEqual(pageWidth - pageMarginX + 1)

    for (let pageIndex = 0; pageIndex < pageLines.length - 1; pageIndex += 1) {
      const lastLine = pageLines[pageIndex][pageLines[pageIndex].length - 1]
      expect(SECTION_HEADINGS.has(lastLine), `orphaned heading "${lastLine}" on page ${pageIndex + 1}`).toBe(false)
    }
  })
})
