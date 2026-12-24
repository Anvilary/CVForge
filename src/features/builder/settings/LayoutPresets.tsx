'use client'

import { useCV } from '@/features/cv/state/CVContext'
import { detectActiveLayoutPreset, LAYOUT_PRESETS } from './layoutPresets'

export function LayoutPresets() {
  const { state, patchSettings } = useCV()
  const active = detectActiveLayoutPreset(state.settings)

  return (
    <div className="py-2 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] text-ink-3 leading-relaxed">
          Start with a density preset, then fine-tune any slider below.
        </p>
        {active === 'custom' && (
          <span className="shrink-0 rounded-full border border-border bg-bg-inset px-2 py-0.5 text-[9px] uppercase tracking-wider text-ink-3">
            Custom
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {LAYOUT_PRESETS.map((preset) => {
          const isActive = active === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => patchSettings(preset.values)}
              aria-pressed={isActive}
              className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                isActive
                  ? 'border-ember bg-ember/15 text-ink'
                  : 'border-border bg-bg-2 text-ink-3 hover:border-border-strong hover:text-ink-2'
              }`}
            >
              <span className="block text-[11px] font-semibold leading-tight">{preset.label}</span>
              <span className="block text-[9px] text-ink-4 mt-0.5 leading-snug">{preset.description}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
