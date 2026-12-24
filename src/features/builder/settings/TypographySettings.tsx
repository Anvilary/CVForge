'use client'

import { useCV } from '@/features/cv/state/CVContext'
import {
  lineHeightToLineSpacing,
  lineSpacingToLineHeight,
} from '@/features/resume-pdf/resumePdfLayoutHelpers'
import { RangeSettingControl } from './RangeSettingControl'

export function TypographySettings() {
  const { state, updateSettingsField } = useCV()
  const { fontSize, nameFontSize, sectionHeadingSize, lineHeight } = state.settings

  const lineSpacingDisplay = lineHeightToLineSpacing(lineHeight)

  return (
    <div className="py-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <RangeSettingControl
          label="Base Size"
          unit="pt"
          value={fontSize}
          onChange={(val) => updateSettingsField('fontSize', val)}
          min={8}
          max={14}
          step={0.5}
          sliderLabel="Adjust body font size"
        />

        <RangeSettingControl
          label="Name Size"
          unit="pt"
          value={nameFontSize}
          onChange={(val) => updateSettingsField('nameFontSize', val)}
          min={14}
          max={32}
          step={1}
          sliderLabel="Adjust header name font size"
        />

        <RangeSettingControl
          label="Heading"
          unit="pt"
          value={sectionHeadingSize}
          onChange={(val) => updateSettingsField('sectionHeadingSize', val)}
          min={10}
          max={18}
          step={0.5}
          sliderLabel="Adjust section heading font size"
        />

        <RangeSettingControl
          label="Line Spacing"
          inputAriaLabel="Line Spacing (0 = tight)"
          inputTitle="0 = tight, 0.5 = default, 1 = loose"
          value={lineSpacingDisplay}
          onChange={(val) => updateSettingsField('lineHeight', lineSpacingToLineHeight(val))}
          step={0.05}
          min={0}
          max={1}
          sliderLabel="Adjust text line density"
        />
      </div>
    </div>
  )
}
