'use client'

import { useCV } from '@/features/cv/state/CVContext'
import { FormField } from '@/features/builder/components/form/FormField'
import { TextInput } from '@/features/builder/components/form/TextInput'
import { TextArea } from '@/features/builder/components/form/TextArea'
import { FieldGroup } from '@/features/builder/components/form/FieldGroup'
import { type Profile } from '@/features/cv/model/types'

export function ProfileEditor() {
  const { state, updateProfileField } = useCV()
  const { profile } = state.resume

  const handleChange = (field: keyof Profile, value: string) => {
    updateProfileField(field, value)
  }

  return (
    <div className="space-y-4">
      <FieldGroup columns={2}>
        <FormField label="Full Name" required>
          <TextInput
            placeholder="e.g. John Doe"
            value={profile.name}
            onChange={(e) => handleChange('name', e.target.value)}
          />
        </FormField>
        <FormField label="Phone" required>
          <TextInput
            type="tel"
            placeholder="+1 234 567 890"
            value={profile.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
          />
        </FormField>
      </FieldGroup>

      <FieldGroup columns={2}>
        <FormField label="Email" required>
          <TextInput
            type="email"
            placeholder="john@example.com"
            value={profile.email}
            onChange={(e) => handleChange('email', e.target.value)}
          />
        </FormField>
        <FormField label="Location" required>
          <TextInput
            placeholder="e.g. New York, NY"
            value={profile.location}
            onChange={(e) => handleChange('location', e.target.value)}
          />
        </FormField>
      </FieldGroup>

      <FieldGroup columns={2}>
        <FormField label="LinkedIn">
          <TextInput
            placeholder="linkedin.com/in/username"
            value={profile.linkedin}
            onChange={(e) => handleChange('linkedin', e.target.value)}
          />
        </FormField>
        <FormField label="GitHub">
          <TextInput
            placeholder="github.com/username"
            value={profile.github}
            onChange={(e) => handleChange('github', e.target.value)}
          />
        </FormField>
      </FieldGroup>

      <FormField label="Personal Website">
        <TextInput
          type="url"
          placeholder="https://example.com"
          value={profile.website}
          onChange={(e) => handleChange('website', e.target.value)}
        />
      </FormField>

      <div>
        <FormField label="Professional Summary">
          <TextArea
            placeholder="Brief overview of your career and skills..."
            value={profile.summary}
            onChange={(e) => handleChange('summary', e.target.value)}
          />
        </FormField>
        <p className="mt-1.5 text-[10px] text-ink-4">
          {profile.summary.trim().length} characters · Aim for 80-600 characters (2-4 concise lines).
        </p>
      </div>
    </div>
  )
}
