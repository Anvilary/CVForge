'use client'

import { useState } from 'react'
import { FormField } from '@/features/builder/components/form/FormField'
import { TextArea } from '@/features/builder/components/form/TextArea'
import { areSkillListsEqual, linesToSkills, skillsToText } from './skillsText'

interface SkillListEditorProps {
  label: string
  placeholder: string
  value: string[]
  onChange: (value: string[]) => void
}

export function SkillListEditor({ label, placeholder, value, onChange }: SkillListEditorProps) {
  const [text, setText] = useState(() => skillsToText(value))
  const [prevValue, setPrevValue] = useState(value)

  // Keep unfinished newlines and spaces while typing, but sync when external state
  // (storage hydration, JSON/PDF import, reset) replaces the skill list.
  if (!areSkillListsEqual(value, prevValue)) {
    setPrevValue(value)
    if (!areSkillListsEqual(linesToSkills(text), value)) {
      setText(skillsToText(value))
    }
  }

  const handleChange = (nextText: string) => {
    setText(nextText)
    const nextSkills = linesToSkills(nextText)
    if (!areSkillListsEqual(nextSkills, value)) {
      onChange(nextSkills)
    }
  }

  const handleBlur = () => {
    const normalized = skillsToText(linesToSkills(text))
    if (normalized !== text) {
      setText(normalized)
    }
  }

  return (
    <FormField label={label}>
      <TextArea
        placeholder={placeholder}
        value={text}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={handleBlur}
      />
    </FormField>
  )
}
