import type { Settings } from '@/features/cv/model/types'

export type AdvancedLayoutSettingKey = keyof Pick<
  Settings,
  | 'topBarHeight'
  | 'contactGap'
  | 'summaryGap'
  | 'sectionHeadingGap'
  | 'titleMetaGap'
  | 'descriptionGap'
  | 'workEntryGap'
  | 'educationEntryGap'
  | 'projectEntryGap'
  | 'languageLineHeight'
>

export interface AdvancedLayoutControl {
  key: AdvancedLayoutSettingKey
  label: string
  sliderLabel: string
  unit: string
  min: number
  max: number
  step: number
}

export interface AdvancedLayoutControlGroup {
  label: string
  gridClassName: string
  controls: readonly AdvancedLayoutControl[]
}

export const advancedLayoutControlGroups: readonly AdvancedLayoutControlGroup[] = [
  {
    label: 'Header',
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
    controls: [
      {
        key: 'topBarHeight',
        label: 'Top bar',
        sliderLabel: 'Adjust accent bar thickness',
        unit: 'pt',
        min: 0,
        max: 16,
        step: 0.5,
      },
      {
        key: 'contactGap',
        label: 'Contact gap',
        sliderLabel: 'Adjust space between contact items',
        unit: 'pt',
        min: 0,
        max: 24,
        step: 0.5,
      },
      {
        key: 'summaryGap',
        label: 'Summary gap',
        sliderLabel: 'Adjust space above summary',
        unit: 'pt',
        min: 0,
        max: 20,
        step: 0.5,
      },
    ],
  },
  {
    label: 'Entry rhythm',
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
    controls: [
      {
        key: 'sectionHeadingGap',
        label: 'Heading gap',
        sliderLabel: 'Adjust space below section titles',
        unit: 'pt',
        min: 2,
        max: 16,
        step: 0.5,
      },
      {
        key: 'titleMetaGap',
        label: 'Title/meta gap',
        sliderLabel: 'Adjust gap between title and subtitle',
        unit: 'pt',
        min: 0,
        max: 10,
        step: 0.5,
      },
      {
        key: 'descriptionGap',
        label: 'Desc. gap',
        sliderLabel: 'Adjust space above entry descriptions',
        unit: 'pt',
        min: 0,
        max: 12,
        step: 0.5,
      },
    ],
  },
  {
    label: 'Per-section entry gap',
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
    controls: [
      {
        key: 'workEntryGap',
        label: 'Work',
        sliderLabel: 'Adjust space between experience entries',
        unit: 'pt',
        min: 0,
        max: 24,
        step: 0.5,
      },
      {
        key: 'educationEntryGap',
        label: 'Education',
        sliderLabel: 'Adjust space between education entries',
        unit: 'pt',
        min: 0,
        max: 24,
        step: 0.5,
      },
      {
        key: 'projectEntryGap',
        label: 'Projects',
        sliderLabel: 'Adjust space between project entries',
        unit: 'pt',
        min: 0,
        max: 24,
        step: 0.5,
      },
    ],
  },
  {
    label: 'Languages',
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
    controls: [
      {
        key: 'languageLineHeight',
        label: 'Line height',
        sliderLabel: 'Adjust languages row spacing',
        unit: 'ratio',
        min: 1,
        max: 2,
        step: 0.05,
      },
    ],
  },
]
