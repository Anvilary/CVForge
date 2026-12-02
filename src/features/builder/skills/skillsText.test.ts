import { describe, expect, it } from 'vitest'
import { areSkillListsEqual, linesToSkills, skillsToText } from './skillsText'

describe('skillsText helpers', () => {
  it('splits multiline strings, trims lines, and drops empty entries', () => {
    expect(linesToSkills('  TypeScript \n\n React\r\n  Node.js  \n')).toEqual([
      'TypeScript',
      'React',
      'Node.js',
    ])
  })

  it('returns an empty array for whitespace-only input', () => {
    expect(linesToSkills('   \n\t\r\n  ')).toEqual([])
  })

  it('formats skill lists back into newline-separated text', () => {
    expect(skillsToText(['TypeScript', 'Clear communication', 'Node.js'])).toBe(
      'TypeScript\nClear communication\nNode.js',
    )
    expect(skillsToText([])).toBe('')
  })

  it('compares skill lists by element order and value', () => {
    expect(areSkillListsEqual(['A', 'B'], ['A', 'B'])).toBe(true)
    expect(areSkillListsEqual(['A', 'B'], ['B', 'A'])).toBe(false)
    expect(areSkillListsEqual(['A'], ['A', 'B'])).toBe(false)
  })
})
