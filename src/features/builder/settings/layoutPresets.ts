import { type Settings } from '@/features/cv/model/types'

export type LayoutPresetId = 'compact' | 'balanced' | 'spacious'

export interface LayoutPreset {
  id: LayoutPresetId
  label: string
  description: string
  values: Partial<Settings>
}

export const LAYOUT_PRESETS: readonly LayoutPreset[] = [
  {
    id: 'compact',
    label: 'Compact',
    description: 'Fit more on 1 page',
    values: {
      fontSize: 10,
      nameFontSize: 16,
      sectionHeadingSize: 10,
      lineHeight: 1.18,
      pageMarginX: 36,
      pageMarginY: 26,
      sectionSpacing: 12,
      profileSpacing: 6,
      contactGap: 10,
      summaryGap: 5,
      sectionHeadingGap: 4,
      workEntryGap: 5,
      educationEntryGap: 5,
      projectEntryGap: 5,
      bulletGap: undefined,
    },
  },
  {
    id: 'balanced',
    label: 'Balanced',
    description: 'Default rhythm',
    values: {
      fontSize: 11,
      nameFontSize: 18,
      sectionHeadingSize: 11,
      lineHeight: 1.5,
      pageMarginX: 50,
      pageMarginY: 34,
      sectionSpacing: 20,
      profileSpacing: 10,
      contactGap: 14,
      summaryGap: 8,
      sectionHeadingGap: 6,
      workEntryGap: 8,
      educationEntryGap: 8,
      projectEntryGap: 8,
      bulletGap: undefined,
    },
  },
  {
    id: 'spacious',
    label: 'Spacious',
    description: 'Open breathing room',
    values: {
      fontSize: 11.5,
      nameFontSize: 22,
      sectionHeadingSize: 12,
      lineHeight: 1.65,
      pageMarginX: 58,
      pageMarginY: 42,
      sectionSpacing: 26,
      profileSpacing: 14,
      contactGap: 16,
      summaryGap: 10,
      sectionHeadingGap: 8,
      workEntryGap: 11,
      educationEntryGap: 10,
      projectEntryGap: 10,
      bulletGap: undefined,
    },
  },
]

const PRESET_KEYS: Array<keyof Settings> = [
  'fontSize',
  'nameFontSize',
  'sectionHeadingSize',
  'lineHeight',
  'pageMarginX',
  'pageMarginY',
  'sectionSpacing',
  'profileSpacing',
  'contactGap',
  'summaryGap',
  'sectionHeadingGap',
  'workEntryGap',
  'educationEntryGap',
  'projectEntryGap',
  'bulletGap',
]

export function detectActiveLayoutPreset(settings: Settings): LayoutPresetId | 'custom' {
  for (const preset of LAYOUT_PRESETS) {
    const matches = PRESET_KEYS.every((key) => {
      const expected = preset.values[key]
      const actual = settings[key]
      if (expected === undefined) return actual === undefined
      if (typeof expected === 'number' && typeof actual === 'number') {
        return Math.abs(actual - expected) < 0.005
      }
      return actual === expected
    })
    if (matches) return preset.id
  }
  return 'custom'
}
