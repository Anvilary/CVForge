'use client'

import { useId, type CSSProperties } from 'react'
import { NumberInput } from '@/features/builder/components/form/NumberInput'

interface RangeSettingControlProps {
  label: string
  unit?: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  inputAriaLabel?: string
  inputTitle?: string
  sliderLabel: string
}

export function RangeSettingControl({
  label,
  unit,
  value,
  onChange,
  min,
  max,
  step = 1,
  inputAriaLabel,
  inputTitle,
  sliderLabel,
}: RangeSettingControlProps) {
  const inputId = useId()
  const safeValue = Number.isFinite(value) ? value : min
  const clampedValue = Math.min(Math.max(safeValue, min), max)
  const pct = max > min ? ((clampedValue - min) / (max - min)) * 100 : 0
  const formattedValue = unit ? `${clampedValue} ${unit}` : String(clampedValue)

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-1 min-w-0">
          <label
            htmlFor={inputId}
            className="text-[10px] font-semibold uppercase tracking-wider text-ink-2 leading-none truncate"
          >
            {label}
            {unit && <span className="sr-only"> ({unit})</span>}
          </label>
          {unit && (
            <span className="text-[9px] text-ink-4 leading-none shrink-0" aria-hidden="true">
              {unit}
            </span>
          )}
        </div>
        <NumberInput
          id={inputId}
          aria-label={inputAriaLabel}
          title={inputTitle}
          value={clampedValue}
          onChange={onChange}
          min={min}
          max={max}
          step={step}
          className="!w-[64px] shrink-0 !py-0.5 !px-1.5 !text-[11px] text-right font-mono !rounded-md"
        />
      </div>
      <input
        type="range"
        className="cv-range-slider"
        aria-label={sliderLabel}
        aria-valuetext={formattedValue}
        min={min}
        max={max}
        step={step}
        value={clampedValue}
        style={{ '--range-pct': `${pct}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}
