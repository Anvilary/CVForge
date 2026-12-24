import { describe, expect, it } from 'vitest'
import { defaultCVState } from '@/features/cv/model/defaults'
import { type CVState } from '@/features/cv/model/types'
import { analyzeExtractionEvidence, type PdfPageEvidence } from '@/lib/parser/extractionDiagnostics'
import { scoreCV } from './scoreCV'
import { normalizedVisibleText } from '@/features/cv/visibleContent'

describe('scoreCV scoring method v3', () => {
  it('scores an empty CV poorly and deterministically', () => {
    const first = scoreCV(freshState())
    const second = scoreCV(freshState())
    expect(first).toEqual(second)
    expect(first.methodVersion).toBe(3)
    expect(first.score).toBeLessThan(40)
  })

  it('improves predictably from incomplete to minimally complete to strong English', () => {
    const incomplete = freshState()
    incomplete.resume.profile.name = 'Alex Morgan'

    const minimal = freshState()
    minimal.resume.profile = {
      ...minimal.resume.profile,
      name: 'Alex Morgan',
      email: 'alex@example.com',
      phone: '+351 910 000 000',
      location: 'Lisbon, Portugal',
      summary: 'Product engineer focused on reliable web applications and clear collaboration across delivery teams.',
    }
    minimal.resume.workExperience = [workEntry('Built reliable internal tools for the product team.')]
    minimal.resume.education = [{
      id: 'education-1',
      school: 'University',
      degree: 'Computer Science',
      location: 'Lisbon',
      startDate: '2016',
      endDate: '2019',
      details: [],
    }]
    minimal.resume.skills.technical = ['TypeScript']

    const strong = strongEnglishState()
    expect(scoreCV(incomplete).score).toBeLessThan(scoreCV(minimal).score)
    expect(scoreCV(minimal).score).toBeLessThan(scoreCV(strong).score)
    expect(scoreCV(strong).score).toBeGreaterThanOrEqual(80)
  })

  it('scores a strong PT-PT CV without an English-language collapse', () => {
    const english = scoreCV(strongEnglishState())
    const portuguese = scoreCV(strongPortugueseState())
    expect(portuguese.language).toBe('Portuguese (Portugal)')
    expect(portuguese.score).toBeGreaterThanOrEqual(75)
    expect(Math.abs(english.score - portuguese.score)).toBeLessThanOrEqual(8)
  })

  it('does not award quantified-impact credit for irrelevant digits', () => {
    const state = strongEnglishState()
    state.resume.workExperience[0].bullets = [
      'Migrated the interface to React 18.',
      'Released version 2 in 2024.',
    ]
    state.resume.workExperience[1].bullets = ['Maintained HTTP 2 services for the Tier 1 team.']
    state.resume.projects[0].bullets = ['Upgraded the project to version 2 in 2024.']
    const metric = scoreCV(state).issues.find((issue) => issue.id === 'metrics')
    expect(metric).toMatchObject({ points: 0, status: 'fail' })
  })

  it('uses normalized visible content rather than serialized hidden state', () => {
    const state = strongEnglishState()
    state.settings.visibleSections.projects = false
    state.resume.projects = [{
      id: 'hidden-project',
      name: 'Hidden project',
      link: '',
      startDate: '',
      endDate: '',
      bullets: ['x'.repeat(12_000)],
    }]
    const visible = normalizedVisibleText(state)
    expect(visible).not.toContain('Hidden project')
    expect(visible.length).toBeLessThan(6_000)
    expect(scoreCV(state).issues.find((issue) => issue.id === 'compactness')?.points).toBe(6)
  })

  it('recognizes strong English and PT-PT action verbs while leaving passive openers penalized', () => {
    const strongEn = strongEnglishState()
    strongEn.resume.workExperience[0].bullets = [
      'Redesigned checkout webhooks to cut p95 latency by 42%.',
      'Mentored four engineers through RFC reviews and on-call drills.',
    ]
    strongEn.resume.workExperience[1].bullets = [
      'Architected multi-region failover across three availability zones.',
      'Migrated billing ledgers with zero downtime.',
    ]
    strongEn.resume.projects[0].bullets = [
      'Standardized CI migration checks used by 40 teams.',
    ]
    expect(scoreCV(strongEn).issues.find((issue) => issue.id === 'action-language')).toMatchObject({
      status: 'pass',
      points: 6,
    })

    const strongPt = strongPortugueseState()
    strongPt.resume.workExperience[0].bullets = [
      'Liderou a transformação do motor transacional com redução de 42% na latência.',
      'Concebeu o coordenador de consenso tolerante a falhas.',
    ]
    strongPt.resume.workExperience[1].bullets = [
      'Desenvolveu protocolos de compressão para poupar 35% de largura de banda.',
      'Padronizou pipelines de integração contínua em 9 equipas.',
    ]
    strongPt.resume.projects[0].bullets = [
      'Implementou monitorização proativa de alertas críticos.',
    ]
    expect(scoreCV(strongPt).issues.find((issue) => issue.id === 'action-language')).toMatchObject({
      status: 'pass',
      points: 6,
    })

    const passive = strongEnglishState()
    passive.resume.workExperience[0].bullets = ['Responsible for maintaining internal dashboards.']
    passive.resume.workExperience[1].bullets = ['Worked on backend API integrations with partner teams.']
    passive.resume.projects[0].bullets = ['Helped with release checklist documentation.']
    expect(scoreCV(passive).issues.find((issue) => issue.id === 'action-language')).toMatchObject({
      status: 'fail',
      points: 0,
    })
  })

  it('reduces parseability when extraction is malformed or image-only', () => {
    const healthyPages = [
      page('Alex Morgan\nExperience\nBuilt reliable products for 12,000 users. '.repeat(12)),
      page('Education\nSkills\nTypeScript React PostgreSQL '.repeat(12)),
    ]
    const brokenPages = [
      page('� � ☠', { fragmentedLineRatio: 0.9, possibleColumnOrder: true }),
      page(''),
    ]
    const healthy = scoreWithPages(strongEnglishState(), healthyPages)
    const broken = scoreWithPages(strongEnglishState(), brokenPages)
    expect(dimensionScore(broken, 'parseability')).toBeLessThan(dimensionScore(healthy, 'parseability'))
    expect(broken.issues.find((issue) => issue.id === 'extraction-empty-pages')?.status).not.toBe('pass')
  })
})

function scoreWithPages(state: CVState, pages: PdfPageEvidence[]) {
  const text = pages.map((page) => page.text).join('\n')
  return scoreCV(state, text, {
    includeExtraction: true,
    extraction: {
      pageCount: pages.length,
      text,
      pageTexts: pages.map((page) => page.text),
      pages,
      metadata: {},
      diagnostics: analyzeExtractionEvidence(pages),
      warnings: [],
    },
  })
}

function dimensionScore(result: ReturnType<typeof scoreCV>, id: string) {
  return result.dimensions.find((dimension) => dimension.id === id)?.score ?? 0
}

function page(text: string, overrides: Partial<PdfPageEvidence> = {}): PdfPageEvidence {
  const lines = text.split('\n').filter(Boolean)
  return {
    text,
    lineCount: lines.length,
    itemCount: lines.length,
    fragmentedLineRatio: 0,
    possibleColumnOrder: false,
    ...overrides,
  }
}

function freshState(): CVState {
  return JSON.parse(JSON.stringify(defaultCVState)) as CVState
}

function strongEnglishState() {
  const state = freshState()
  state.resume.profile = {
    name: 'Alex Morgan',
    email: 'alex@example.com',
    phone: '+351 910 000 000',
    location: 'Lisbon, Portugal',
    website: 'https://alex.example.com',
    github: 'https://github.com/alex',
    linkedin: 'https://linkedin.com/in/alex',
    summary: 'Product engineer with eight years of experience delivering reliable web platforms, accessible interfaces, and measurable operational improvements.',
  }
  state.resume.workExperience = [
    workEntry('Reduced checkout errors by 32% while delivering a clearer customer experience.'),
    {
      ...workEntry('Led a platform migration that supported 12,000 active users across three regions.'),
      id: 'work-2',
      company: 'Northstar',
      role: 'Senior Engineer',
    },
  ]
  state.resume.education = [{
    id: 'education-1',
    school: 'University of Lisbon',
    degree: 'Computer Science',
    location: 'Lisbon',
    startDate: '2012',
    endDate: '2016',
    details: ['Distributed systems and human-computer interaction.'],
  }]
  state.resume.projects = [{
    id: 'project-1',
    name: 'Release Platform',
    link: 'https://alex.example.com/releases',
    startDate: '2023',
    endDate: '2024',
    bullets: ['Automated delivery workflows to support 12 releases per month with clear rollback controls.'],
  }]
  state.resume.skills.technical = ['TypeScript', 'React', 'PostgreSQL', 'Accessibility']
  return state
}

function strongPortugueseState() {
  const state = strongEnglishState()
  state.resume.profile.summary = 'Engenheiro de produto com oito anos de experiência na entrega de plataformas web fiáveis, interfaces acessíveis e melhorias operacionais mensuráveis.'
  state.resume.workExperience = [
    workEntry('Reduzi os erros de checkout em 32% e melhorei a experiência dos clientes.'),
    {
      ...workEntry('Liderei uma migração de plataforma utilizada por 12 mil clientes em três regiões.'),
      id: 'work-2',
      company: 'Northstar',
      role: 'Engenheiro Sénior',
    },
  ]
  state.resume.projects[0].bullets = ['Automatizei as entregas para suportar 12 lançamentos por mês com controlos claros de reversão.']
  state.settings.sectionTitles = {
    workExperience: 'Experiência Profissional',
    education: 'Formação Académica',
    projects: 'Projetos',
    skills: 'Competências',
    languages: 'Idiomas',
    customSections: 'Certificações',
  }
  return state
}

function workEntry(bullet: string) {
  return {
    id: 'work-1',
    company: 'Anvilary',
    role: 'Product Engineer',
    location: 'Lisbon',
    startDate: '2020',
    endDate: '',
    isCurrent: true,
    bullets: [bullet],
  }
}

describe('PDF headings are judged from the extracted text', () => {
  const readable = ['Alex Morgan', 'alex@example.com', 'EXPERIENCE', 'Engineer at Acme Jan 2020 - Present', 'EDUCATION', 'BSc Computing', 'SKILLS', 'TypeScript, Docker'].join('\n')
  const tracked = readable
    .replace('EXPERIENCE', 'E X P E R I E N C E')
    .replace('EDUCATION', 'E D U C AT I O N')
    .replace('SKILLS', 'S K I L L S')

  function pdfIssue(text: string, id: string) {
    const result = scoreCV(freshState(), text, { includeExtraction: true, language: 'en' })
    return result.issues.find((issue) => issue.id === id)
  }

  it('passes the heading check when the core headings are readable', () => {
    expect(pdfIssue(readable, 'section-headings')?.status).toBe('pass')
    expect(pdfIssue(readable, 'extraction-letter-spaced-text')?.status).toBe('pass')
  })

  it('fails the heading check and the parseability signal for letter-spaced headings, even though the draft titles are CVForge defaults', () => {
    const headings = pdfIssue(tracked, 'section-headings')
    expect(headings?.status).not.toBe('pass')
    expect(headings?.detected).toContain('recognized as headings')
    expect(pdfIssue(tracked, 'extraction-letter-spaced-text')?.status).toBe('fail')
  })

  it('judges headings by vocabulary in the text, and leaves a document with no recognizable heading unjudged', () => {
    const variants = ['Key Skills', 'Relevant Experience', 'Education & Certifications', 'Alex', '- built things'].join('\n')
    expect(pdfIssue(variants, 'section-headings')?.status).toBe('pass')
    const german = ['Max Mustermann', 'Berufserfahrung', 'Ausbildung', 'Kenntnisse', 'Software Entwickler bei Acme'].join('\n')
    const issue = pdfIssue(german, 'section-headings')
    expect(issue?.status).toBe('pass')
    expect(issue?.detected).toContain('not judged')
  })

  it('still judges a Builder CV by its configured section titles', () => {
    const result = scoreCV(freshState(), '', { language: 'en' })
    expect(result.issues.find((issue) => issue.id === 'section-headings')?.status).toBe('pass')
  })
})
