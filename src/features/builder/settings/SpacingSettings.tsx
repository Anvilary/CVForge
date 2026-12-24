'use client'

import { useCV } from '@/features/cv/state/CVContext'
import { scaleBulletRowMargin } from '@/features/resume-pdf/resumePdfLayoutHelpers'
import { RangeSettingControl } from './RangeSettingControl'

export function SpacingSettings() {
  const { state, updateSettingsField } = useCV()
  const {
    sectionSpacing,
    profileSpacing,
    pageMarginX = 50,
    pageMarginY = 34,
    bulletGap,
    lineHeight,
  } = state.settings

  const effectiveBulletGap = bulletGap ?? scaleBulletRowMargin(lineHeight)

  return (
    <div className="py-2 space-y-4">
      <div>
        <p className="text-[9px] font-semibold uppercase tracking-wider text-ink-4 mb-2">
          Page Margins
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <RangeSettingControl
            label="Side Margins"
            unit="pt"
            value={pageMarginX}
            onChange={(val) => updateSettingsField('pageMarginX', val)}
            min={24}
            max={72}
            step={1}
            sliderLabel="Adjust left and right page margins"
          />
          <RangeSettingControl
            label="Top/Bottom"
            unit="pt"
            value={pageMarginY}
            onChange={(val) => updateSettingsField('pageMarginY', val)}
            min={20}
            max={64}
            step={1}
            sliderLabel="Adjust top and bottom page margins"
          />
        </div>
      </div>

      <div>
        <p className="text-[9px] font-semibold uppercase tracking-wider text-ink-4 mb-2">
          Section &amp; Bullet Gaps
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <RangeSettingControl
            label="Section"
            unit="px"
            inputAriaLabel="Section Spacing"
            value={sectionSpacing}
            onChange={(val) => updateSettingsField('sectionSpacing', val)}
            min={0}
            max={50}
            step={1}
            sliderLabel="Adjust vertical gap between sections"
          />
          <RangeSettingControl
            label="Profile"
            unit="px"
            inputAriaLabel="Profile Spacing"
            value={profileSpacing}
            onChange={(val) => updateSettingsField('profileSpacing', val)}
            min={0}
            max={40}
            step={1}
            sliderLabel="Adjust gap below header"
          />
          <RangeSettingControl
            label="Bullet Gap"
            unit="pt"
            value={effectiveBulletGap}
            onChange={(val) => updateSettingsField('bulletGap', val)}
            min={0}
            max={8}
            step={0.5}
            sliderLabel="Adjust gap between bullet items"
          />
        </div>
      </div>
    </div>
  )
}
