'use client'

import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react'

interface NumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'onKeyDown'> {
  value: number
  onChange: (value: number) => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  className?: string
}

function parseBound(bound: number | string | undefined): number | undefined {
  if (bound === undefined || bound === '') return undefined
  const num = Number(bound)
  return Number.isFinite(num) ? num : undefined
}

function clampNumeric(value: number, min: number | string | undefined, max: number | string | undefined): number {
  let next = value
  const minNum = parseBound(min)
  const maxNum = parseBound(max)
  if (minNum !== undefined) next = Math.max(minNum, next)
  if (maxNum !== undefined) next = Math.min(maxNum, next)
  return next
}

export function NumberInput({
  value,
  onChange,
  onKeyDown,
  onFocus,
  onBlur,
  className = '',
  min,
  max,
  ...props
}: NumberInputProps) {
  const [draft, setDraft] = useState(() => String(value))
  const isFocusedRef = useRef(false)

  useEffect(() => {
    if (!isFocusedRef.current) {
      setDraft(String(value))
    }
  }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    setDraft(raw)

    const trimmed = raw.trim()
    if (trimmed === '' || trimmed.endsWith('.') || trimmed.endsWith('-')) return

    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) return

    onChange(clampNumeric(parsed, min, max))
  }

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    isFocusedRef.current = true
    onFocus?.(e)
  }

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    isFocusedRef.current = false
    const trimmed = draft.trim()
    const parsed = Number(trimmed)
    if (trimmed === '' || !Number.isFinite(parsed)) {
      setDraft(String(value))
    } else {
      const clamped = clampNumeric(parsed, min, max)
      if (clamped !== value) {
        onChange(clamped)
      }
      setDraft(String(clamped))
    }
    onBlur?.(e)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      e.currentTarget.blur()
    }
    onKeyDown?.(e)
  }

  return (
    <input
      type="number"
      className={`w-full bg-bg-2 border border-border rounded-lg px-3 py-2 text-sm text-ink placeholder:text-ink-4 focus:border-ember outline-none focus-visible:outline-none transition-colors ${className}`}
      value={draft}
      min={min}
      max={max}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      {...props}
    />
  )
}
