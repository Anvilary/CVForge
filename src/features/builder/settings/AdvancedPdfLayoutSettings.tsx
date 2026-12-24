'use client'

import { useCV } from '@/features/cv/state/CVContext'
import { advancedLayoutControlGroups } from './advancedLayoutControls'
import { RangeSettingControl } from './RangeSettingControl'

function GroupLabel({ children }: { children: string }) {
  return (
    <p className="text-[9px] font-semibold uppercase tracking-wider text-ink-4 mb-2">
      {children}
    </p>
  )
}

export function AdvancedPdfLayoutSettings() {
  const { state, updateSettingsField } = useCV()

  return (
    <div className="py-2 space-y-4">
      {advancedLayoutControlGroups.map((group) => (
        <div key={group.label}>
          <GroupLabel>{group.label}</GroupLabel>
          <div className={group.gridClassName}>
            {group.controls.map((control) => (
              <RangeSettingControl
                key={control.key}
                label={control.label}
                sliderLabel={control.sliderLabel}
                unit={control.unit}
                value={state.settings[control.key]}
                onChange={(val) => updateSettingsField(control.key, val)}
                min={control.min}
                max={control.max}
                step={control.step}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
