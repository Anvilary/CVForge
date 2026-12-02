import { describe, expect, it } from 'vitest'
import { defaultCVState } from '@/features/cv/model/defaults'
import { type CVState } from '@/features/cv/model/types'
import {
  addFeaturedSkill,
  moveFeaturedSkill,
  removeFeaturedSkill,
  updateFeaturedSkill,
  updateSoftSkills,
  updateTechnicalSkills,
} from './cvSkillsUpdates'

function cloneDefault(): CVState {
  return JSON.parse(JSON.stringify(defaultCVState)) as CVState
}

describe('skills state updates', () => {
  it('updates technical skills immutably without altering soft skills', () => {
    const state = cloneDefault()
    state.resume.skills.soft = ['Mentoring']

    const next = updateTechnicalSkills(state, ['TypeScript', 'React'])

    expect(next).not.toBe(state)
    expect(next.resume).not.toBe(state.resume)
    expect(next.resume.skills).not.toBe(state.resume.skills)
    expect(next.resume.skills.technical).toEqual(['TypeScript', 'React'])
    expect(next.resume.skills.soft).toEqual(['Mentoring'])
    expect(state.resume.skills.technical).toEqual([])
  })

  it('updates soft skills immutably without altering technical skills', () => {
    const state = cloneDefault()
    state.resume.skills.technical = ['PostgreSQL']

    const next = updateSoftSkills(state, ['Clear communication', 'Code review'])

    expect(next.resume).not.toBe(state.resume)
    expect(next.resume.skills).not.toBe(state.resume.skills)
    expect(next.resume.skills.soft).toEqual(['Clear communication', 'Code review'])
    expect(next.resume.skills.technical).toEqual(['PostgreSQL'])
    expect(state.resume.skills.soft).toEqual([])
  })

  it('adds, edits, moves, and removes featured skills while preserving saved ratings', () => {
    const added = addFeaturedSkill(cloneDefault())
    expect(added.resume.skills.featuredWithRating).toEqual([{ skill: '', rating: 0 }])

    const withFirst = updateFeaturedSkill(added, 0, { skill: 'React', rating: 4 })
    const renamed = updateFeaturedSkill(withFirst, 0, { skill: 'React Native' })
    expect(renamed.resume.skills.featuredWithRating).toEqual([{ skill: 'React Native', rating: 4 }])

    const withSecond = updateFeaturedSkill(addFeaturedSkill(renamed), 1, { skill: 'TypeScript' })
    const moved = moveFeaturedSkill(withSecond, 1, 'up')
    expect(moved.resume.skills.featuredWithRating.map((entry) => entry.skill)).toEqual([
      'TypeScript',
      'React Native',
    ])

    const removed = removeFeaturedSkill(moved, 0)
    expect(removed.resume.skills.featuredWithRating).toEqual([{ skill: 'React Native', rating: 4 }])
  })
})
