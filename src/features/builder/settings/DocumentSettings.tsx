'use client'

import { useCV } from '@/features/cv/state/CVContext'
import { SelectInput } from '@/features/builder/components/form/SelectInput'
import { FieldLabel } from '@/features/builder/components/form/FieldLabel'
import { ThemeColorPicker } from './ThemeColorPicker'
import { FontFamilyPicker } from './FontFamilyPicker'
import { SettingControl } from './SettingControl'
import {
  type DocumentSize,
  type HeaderAlignment,
  type SectionHeaderStyle,
} from '@/features/cv/model/types'

const HEADER_ALIGNMENTS: ReadonlyArray<{ value: HeaderAlignment; label: string }> = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Centered' },
]

const SECTION_HEADER_STYLES: ReadonlyArray<{ value: SectionHeaderStyle; label: string }> = [
  { value: 'accent', label: 'Accent' },
  { value: 'rule', label: 'Underline' },
  { value: 'minimal', label: 'Minimal' },
]

export function DocumentSettings() {
  const { state, updateSettingsField } = useCV()
  const {
    documentSize,
    themeColor,
    fontFamily,
    headerAlignment = 'left',
    sectionHeaderStyle = 'accent',
  } = state.settings

  return (
    <div className="py-2 space-y-3">
      <div>
        <FieldLabel className="mb-1 text-[11px]">Theme Color</FieldLabel>
        <ThemeColorPicker
          value={themeColor}
          onChange={(val) => updateSettingsField('themeColor', val)}
        />
      </div>

      <div>
        <FieldLabel className="mb-1.5 text-[11px]">Font Family</FieldLabel>
        <FontFamilyPicker
          value={fontFamily}
          onChange={(val) => updateSettingsField('fontFamily', val)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SettingControl label="Page Size">
          <SelectInput
            value={documentSize}
            options={[
              { label: 'A4 (EU)', value: 'A4' },
              { label: 'Letter (US)', value: 'Letter' },
            ]}
            onChange={(e) => updateSettingsField('documentSize', e.target.value as DocumentSize)}
          />
        </SettingControl>

        <div>
          <FieldLabel className="mb-1 text-[10px] uppercase tracking-wider text-ink-2">
            Header Layout
          </FieldLabel>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Header layout">
            {HEADER_ALIGNMENTS.map((option) => {
              const selected = headerAlignment === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateSettingsField('headerAlignment', option.value)}
                  aria-pressed={selected}
                  className={`flex-1 px-2 py-1 text-[10px] rounded border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-ember/15 border-ember text-ink'
                      : 'bg-bg-2 border-border text-ink-3 hover:border-border-strong hover:text-ink-2'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div>
        <FieldLabel className="mb-1 text-[10px] uppercase tracking-wider text-ink-2">
          Section Headings
        </FieldLabel>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Section heading style">
          {SECTION_HEADER_STYLES.map((option) => {
            const selected = sectionHeaderStyle === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => updateSettingsField('sectionHeaderStyle', option.value)}
                aria-pressed={selected}
                className={`flex-1 px-2 py-1 text-[10px] rounded border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-ember/15 border-ember text-ink'
                    : 'bg-bg-2 border-border text-ink-3 hover:border-border-strong hover:text-ink-2'
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
