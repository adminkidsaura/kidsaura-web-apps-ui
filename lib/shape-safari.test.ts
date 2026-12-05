import { describe, expect, it } from 'vitest'
import { activityModes, generateSafariQuestions, shapeGeometry, shapeNames, type ActivityMode } from './shape-safari'

function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 48271) % 2147483647
    return (state - 1) / 2147483646
  }
}

describe('Shape Safari question generation', () => {
  it.each(activityModes)('generates valid, fresh %s questions', (mode: ActivityMode) => {
    const questions = generateSafariQuestions({ mode, count: 10, random: seededRandom(42) })
    expect(questions).toHaveLength(10)
    for (const question of questions) {
      expect(question.activity).toBe(mode)
      expect(question.options).toHaveLength(mode === 'name' ? 4 : 3)
      expect(new Set(question.options).size).toBe(mode === 'name' ? 4 : 3)
      expect(question.options.filter((option) => option === question.correctAnswer)).toHaveLength(1)
      expect(question.prompt.length).toBeGreaterThan(0)
      expect(question.explanation.length).toBeGreaterThan(0)
    }
  })

  it('asks children to find a shape and provides four shape-only answers', () => {
    const questions = generateSafariQuestions({ mode: 'name', count: 10, random: seededRandom(2026) })
    for (const question of questions) {
      expect(question.prompt).toMatch(/^Find the [a-z]+\.$/)
      expect(question.shape).toBeUndefined()
      expect(question.options).toHaveLength(4)
      expect(question.options.every((option) => shapeNames.includes(option as typeof shapeNames[number]))).toBe(true)
      expect(question.options.filter((option) => option === question.correctAnswer)).toHaveLength(1)
      expect(question.options).toContain(question.correctAnswer)
    }
  })

  it('uses the correct side and corner counts for each basic shape', () => {
    const questions = generateSafariQuestions({ mode: 'sides', count: 10, random: seededRandom(7) })
    for (const question of questions) {
      expect(question.shape).toBeTruthy()
      expect(question.correctAnswer).toBe(String(question.prompt.includes('corners') ? shapeGeometry[question.shape!].corners : shapeGeometry[question.shape!].sides))
    }
  })

  it('uses the correct geometry counts for the added shapes', () => {
    expect(shapeGeometry.Diamond).toEqual({ sides: 4, corners: 4 })
    expect(shapeGeometry.Star).toEqual({ sides: 10, corners: 10 })
    expect(shapeGeometry.Oval).toEqual({ sides: 0, corners: 0 })
    expect(shapeGeometry.Heart).toEqual({ sides: 0, corners: 1 })
    expect(shapeGeometry.Crescent).toEqual({ sides: 0, corners: 2 })
  })

  it('varies Shape Builder prompts within a round', () => {
    const questions = generateSafariQuestions({ mode: 'builder', count: 10, random: seededRandom(12) })
    const nextRound = generateSafariQuestions({ mode: 'builder', count: 10, random: seededRandom(19) })
    expect(new Set(questions.map((question) => question.prompt)).size).toBeGreaterThan(1)
    expect(questions.map((question) => question.prompt)).not.toEqual(nextRound.map((question) => question.prompt))
  })

  it('keeps a generated repeating pattern aligned to its correct next shape', () => {
    const questions = generateSafariQuestions({ mode: 'pattern', count: 10, difficulty: 'hard', random: seededRandom(81) })
    for (const question of questions) {
      const pattern = question.pattern!
      const cycleLength = question.difficulty === 'easy' ? 2 : question.difficulty === 'medium' ? 3 : 4
      expect(question.correctAnswer).toBe(pattern[pattern.length % cycleLength])
      expect(shapeNames).toContain(question.correctAnswer)
    }
  })

  it.each([5, 10, 15])('creates a mixed session of %i questions', (count) => {
    const questions = generateSafariQuestions({ mode: 'mixed', count, random: seededRandom(100 + count) })
    expect(questions).toHaveLength(count)
    expect(questions.every((question) => activityModes.includes(question.activity))).toBe(true)
    if (count >= activityModes.length) expect(new Set(questions.map((question) => question.activity))).toEqual(new Set(activityModes))
  })

  it('rejects unsupported mixed game lengths', () => {
    expect(() => generateSafariQuestions({ mode: 'mixed', count: 7 })).toThrow('Choose 5, 10, or 15')
  })
})
