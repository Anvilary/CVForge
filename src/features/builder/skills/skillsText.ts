export function linesToSkills(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

export function skillsToText(skills: readonly string[]): string {
  return skills.join('\n')
}

export function areSkillListsEqual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index])
}
