import { useMemo, type Dispatch } from 'react'
import { type CVAction } from './cvActions'
import { type CVContextValue } from './cvContextTypes'

type CVActions = Omit<CVContextValue, 'state' | 'persistence'>

export function useCVActions(dispatch: Dispatch<CVAction>) {
  return useMemo(() => createCVActions(dispatch), [dispatch])
}

function createCVActions(dispatch: Dispatch<CVAction>): CVActions {
  return {
    updateProfileField: (field, value) => dispatch({ type: 'UPDATE_PROFILE_FIELD', field, value }),
    updateSettingsField: (field, value) => dispatch({ type: 'UPDATE_SETTINGS_FIELD', field, value }),
    patchSettings: (patch) => dispatch({ type: 'PATCH_SETTINGS', patch }),
    addSectionItem: (sectionKey) => dispatch({ type: 'ADD_SECTION_ITEM', sectionKey }),
    updateSectionItem: (sectionKey, id, field, value) => dispatch({ type: 'UPDATE_SECTION_ITEM', sectionKey, id, field, value }),
    removeSectionItem: (sectionKey, id) => dispatch({ type: 'REMOVE_SECTION_ITEM', sectionKey, id }),
    moveSectionItem: (sectionKey, id, direction) => dispatch({ type: 'MOVE_SECTION_ITEM', sectionKey, id, direction }),
    updateTechnicalSkills: (value) => dispatch({ type: 'UPDATE_TECHNICAL_SKILLS', value }),
    updateSoftSkills: (value) => dispatch({ type: 'UPDATE_SOFT_SKILLS', value }),
    addFeaturedSkill: () => dispatch({ type: 'ADD_FEATURED_SKILL' }),
    updateFeaturedSkill: (index, patch) => dispatch({ type: 'UPDATE_FEATURED_SKILL', index, patch }),
    removeFeaturedSkill: (index) => dispatch({ type: 'REMOVE_FEATURED_SKILL', index }),
    moveFeaturedSkill: (index, direction) => dispatch({ type: 'MOVE_FEATURED_SKILL', index, direction }),
    resetState: () => dispatch({ type: 'RESET_STATE' }),
    resetSettings: () => dispatch({ type: 'RESET_SETTINGS' }),
    replaceState: (state) => dispatch({ type: 'REPLACE_STATE', state }),
  }
}
