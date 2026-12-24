import { type CVState } from '@/features/cv/model/types'
import { countLetterSpacedLines } from '@/lib/parser/extractionDiagnostics'
import { readableCoreHeadings } from '@/lib/parser/heuristic/sectionDetection'

export type AnalyzerLanguage = 'en' | 'pt-PT' | 'neutral'

const EN_ACTION_VERBS = [
  'accelerated', 'achieved', 'analyzed', 'architected', 'authored', 'automated',
  'built', 'consolidated', 'coordinated', 'created', 'delivered', 'designed',
  'developed', 'drove', 'engineered', 'established', 'expanded', 'facilitated',
  'implemented', 'improved', 'increased', 'launched', 'led', 'maintained',
  'managed', 'mentored', 'migrated', 'modernized', 'optimized', 'orchestrated',
  'owned', 'partnered', 'pioneered', 'published', 'redesigned', 'reduced',
  'refactored', 'remediated', 'resolved', 'revamped', 'saved', 'scaled',
  'shipped', 'spearheaded', 'standardized', 'streamlined', 'strengthened',
  'transformed', 'upgraded', 'validated',
]

const PT_ACTION_VERBS = [
  'arquitetei', 'arquitetou', 'aumentei', 'aumentou', 'automatizei', 'automatizou',
  'colaborei', 'colaborou', 'concebi', 'concebeu', 'construí', 'construiu',
  'coordenei', 'coordenou', 'criei', 'criou', 'desenvolvi', 'desenvolveu',
  'entreguei', 'entregou', 'estabeleci', 'estabeleceu', 'expandi', 'expandiu',
  'geri', 'geriu', 'implementei', 'implementou', 'lancei', 'lançou',
  'liderei', 'liderou', 'melhorei', 'melhorou', 'mentorei', 'mentorou',
  'migrei', 'migrou', 'modernizei', 'modernizou', 'otimizei', 'otimizou',
  'padronizei', 'padronizou', 'publiquei', 'publicou', 'redesenhei', 'redesenhou',
  'reduzi', 'reduziu', 'resolvi', 'resolveu', 'simplifiquei', 'simplificou',
  'transformei', 'transformou',
]

const SECTION_PATTERNS = {
  en: {
    workExperience: /\b(experience|employment|work)\b/i,
    education: /\b(education|training|qualifications?|academic)\b/i,
    projects: /\b(projects?|portfolio)\b/i,
    skills: /\b(skills?|competencies|technologies|aptitudes)\b/i,
  },
  'pt-PT': {
    workExperience: /\b(experi[eê]ncia(?:\s+profissional)?|historial\s+profissional)\b/i,
    education: /\b(forma[cç][aã]o(?:\s+acad[eé]mica)?|educa[cç][aã]o|qualifica[cç][oõ]es)\b/i,
    projects: /\b(projetos?|portef[oó]lio)\b/i,
    skills: /\b(compet[eê]ncias|aptid[oõ]es|tecnologias|conhecimentos)\b/i,
  },
} as const

export function selectAnalyzerLanguage(
  state: CVState,
  visibleText: string,
  explicitLanguage?: AnalyzerLanguage,
): AnalyzerLanguage {
  if (explicitLanguage) return explicitLanguage

  const headings = Object.values(state.settings.sectionTitles).join(' ')
  const sample = `${headings}\n${visibleText}`.toLowerCase()
  const ptEvidence = evidenceCount(sample, [
    /\bexperi[eê]ncia profissional\b/g,
    /\bforma[cç][aã]o acad[eé]mica\b/g,
    /\bcompet[eê]ncias\b/g,
    /\baptid[oõ]es\b/g,
    /\bidiomas\b/g,
    /\bcertifica[cç][oõ]es\b/g,
    /\b(resumo|perfil|educa[cç][aã]o|projetos?|tecnologias)\b/g,
    new RegExp(`\\b(${PT_ACTION_VERBS.join('|')})\\b`, 'g'),
  ])
  const enEvidence = evidenceCount(sample, [
    /\bwork experience\b/g,
    /\bprofessional summary\b/g,
    /\b(education|projects?|skills|languages|certifications)\b/g,
    new RegExp(`\\b(${EN_ACTION_VERBS.join('|')})\\b`, 'g'),
  ])

  if (ptEvidence >= 2 && ptEvidence > enEvidence) return 'pt-PT'
  if (enEvidence >= 2 && enEvidence >= ptEvidence) return 'en'
  return 'neutral'
}

export function actionLanguagePoints(state: CVState, language: AnalyzerLanguage) {
  const bullets = collectBullets(state).filter((bullet) => bullet.trim())
  if (!bullets.length) return { points: 0, actionLed: 0, total: 0, language }
  if (language === 'neutral') {
    return { points: 3, actionLed: 0, total: bullets.length, language }
  }

  const verbs = language === 'pt-PT' ? PT_ACTION_VERBS : EN_ACTION_VERBS
  const actionPattern = new RegExp(`^(${verbs.join('|')})\\b`, 'i')
  const actionLed = bullets.filter((bullet) => actionPattern.test(bullet.trim())).length
  const ratio = actionLed / bullets.length
  return {
    points: ratio >= 0.6 ? 6 : ratio >= 0.3 ? 3 : actionLed > 0 ? 1 : 0,
    actionLed,
    total: bullets.length,
    language,
  }
}

const CORE_HEADING_LABELS = { experience: 'Experience', education: 'Education', skills: 'Skills' } as const
const MIN_CORE_HEADINGS = 2

// For an uploaded PDF the headings that matter are the ones in the extracted
// text, not the titles of the draft built from it (those are CVForge's defaults).
// Headings are judged only when there is evidence to judge: letter-spaced
// headings fail, one recognized heading needs a second, and a document with no
// English or Portuguese heading at all is left unjudged like any other language,
// because its vocabulary is unknown rather than wrong.
export function recognizableSectionHeadings(state: CVState, language: AnalyzerLanguage, extractedText?: string) {
  if (extractedText?.trim()) {
    const found = readableCoreHeadings(extractedText).map((key) => CORE_HEADING_LABELS[key])
    const letterSpaced = countLetterSpacedLines(extractedText) > 0
    if (found.length >= MIN_CORE_HEADINGS) return { recognized: true, fallback: false, found, letterSpaced }
    if (letterSpaced || found.length > 0) return { recognized: false, fallback: false, found, letterSpaced }
    return { recognized: true, fallback: true, found, letterSpaced }
  }

  if (language === 'neutral') {
    const allPresent = [
      state.settings.sectionTitles.workExperience,
      state.settings.sectionTitles.education,
      state.settings.sectionTitles.projects,
      state.settings.sectionTitles.skills,
    ].every((title) => title.trim().length > 0)
    return { recognized: allPresent, fallback: true }
  }

  const patterns = SECTION_PATTERNS[language]
  const titles = state.settings.sectionTitles
  return {
    recognized: patterns.workExperience.test(titles.workExperience)
      && patterns.education.test(titles.education)
      && patterns.projects.test(titles.projects)
      && patterns.skills.test(titles.skills),
    fallback: false,
  }
}

export function languageLabel(language: AnalyzerLanguage) {
  if (language === 'pt-PT') return 'Portuguese (Portugal)'
  if (language === 'en') return 'English'
  return 'language-neutral fallback'
}

function evidenceCount(text: string, patterns: RegExp[]) {
  return patterns.reduce((total, pattern) => total + (text.match(pattern)?.length ?? 0), 0)
}

function collectBullets(state: CVState) {
  return [
    ...state.resume.workExperience.flatMap((item) => item.bullets),
    ...state.resume.projects.flatMap((item) => item.bullets),
    ...state.resume.customSections.flatMap((item) => item.bullets),
  ]
}
