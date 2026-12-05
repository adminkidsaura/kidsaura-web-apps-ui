export const shapeNames = ['Circle', 'Square', 'Triangle', 'Rectangle', 'Diamond', 'Star', 'Oval', 'Heart', 'Crescent'] as const
export type ShapeName = typeof shapeNames[number]
export const activityModes = ['name', 'sides', 'detective', 'match', 'pattern', 'builder'] as const
export type ActivityMode = typeof activityModes[number]
export type Difficulty = 'easy' | 'medium' | 'hard'

export const safariActivities: { id: ActivityMode; title: string; emoji: string; colour: string; preview: string }[] = [
  { id: 'name', title: 'Find the Shape', emoji: '🔎', colour: 'bg-[#dff2ff]', preview: 'Find the square.' },
  { id: 'sides', title: 'Count Sides', emoji: '🦒', colour: 'bg-[#fff0c2]', preview: '△  3 sides' },
  { id: 'detective', title: 'Shape Detective', emoji: '🦁', colour: 'bg-[#ffe1d1]', preview: '🕰️  →  ?' },
  { id: 'match', title: 'Shape Match', emoji: '🐵', colour: 'bg-[#e8ddff]', preview: '🚪  ↔  ▭' },
  { id: 'pattern', title: 'What Comes Next?', emoji: '🦜', colour: 'bg-[#dff4df]', preview: '🔵 🔺 🔵 ?' },
  { id: 'builder', title: 'Shape Builder', emoji: '🐘', colour: 'bg-[#ffe0ec]', preview: '🏠  ▲  ▭' },
]

export type SafariQuestion = {
  id: string
  activity: ActivityMode
  prompt: string
  correctAnswer: string
  options: string[]
  explanation: string
  shape?: ShapeName
  objectEmoji?: string
  objectName?: string
  pattern?: ShapeName[]
  difficulty: Difficulty
}

type GeneratorOptions = {
  mode: ActivityMode | 'mixed'
  count?: number
  difficulty?: Difficulty
  random?: () => number
}

const objects = [
  { name: 'clock', emoji: '🕰️', shape: 'Circle' },
  { name: 'door', emoji: '🚪', shape: 'Rectangle' },
  { name: 'square window', emoji: '🪟', shape: 'Square' },
  { name: 'pizza slice', emoji: '🍕', shape: 'Triangle' },
  { name: 'book', emoji: '📕', shape: 'Rectangle' },
  { name: 'floor tile', emoji: '🔲', shape: 'Square' },
  { name: 'kite', emoji: '🪁', shape: 'Diamond' },
  { name: 'star cookie', emoji: '⭐', shape: 'Star' },
  { name: 'egg', emoji: '🥚', shape: 'Oval' },
  { name: 'heart balloon', emoji: '🎈', shape: 'Heart' },
  { name: 'crescent moon', emoji: '🌙', shape: 'Crescent' },
] satisfies { name: string; emoji: string; shape: ShapeName }[]

export const shapeGeometry: Record<ShapeName, { sides: number; corners: number }> = {
  Circle: { sides: 0, corners: 0 },
  Square: { sides: 4, corners: 4 },
  Triangle: { sides: 3, corners: 3 },
  Rectangle: { sides: 4, corners: 4 },
  Diamond: { sides: 4, corners: 4 },
  Star: { sides: 10, corners: 10 },
  Oval: { sides: 0, corners: 0 },
  Heart: { sides: 0, corners: 1 },
  Crescent: { sides: 0, corners: 2 },
}

const buildTasks = [
  { objectName: 'house', emoji: '🏠', part: 'roof', answer: 'Triangle' },
  { objectName: 'house', emoji: '🏠', part: 'door', answer: 'Rectangle' },
  { objectName: 'house', emoji: '🏠', part: 'window', answer: 'Square' },
  { objectName: 'robot', emoji: '🤖', part: 'head', answer: 'Square' },
  { objectName: 'robot', emoji: '🤖', part: 'eyes', answer: 'Circle' },
  { objectName: 'robot', emoji: '🤖', part: 'body', answer: 'Rectangle' },
  { objectName: 'train', emoji: '🚂', part: 'wheels', answer: 'Circle' },
  { objectName: 'train', emoji: '🚂', part: 'carriage', answer: 'Rectangle' },
  { objectName: 'boat', emoji: '⛵', part: 'sail', answer: 'Triangle' },
  { objectName: 'flower', emoji: '🌼', part: 'middle', answer: 'Circle' },
  { objectName: 'kite', emoji: '🪁', part: 'body', answer: 'Triangle' },
  { objectName: 'gift box', emoji: '🎁', part: 'box', answer: 'Square' },
  { objectName: 'kite', emoji: '🪁', part: 'body', answer: 'Diamond' },
  { objectName: 'night sky', emoji: '🌌', part: 'star', answer: 'Star' },
  { objectName: 'egg cup', emoji: '🥚', part: 'egg', answer: 'Oval' },
  { objectName: 'card', emoji: '💌', part: 'decoration', answer: 'Heart' },
  { objectName: 'night sky', emoji: '🌙', part: 'moon', answer: 'Crescent' },
] satisfies { objectName: string; emoji: string; part: string; answer: ShapeName }[]

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))]
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[result[index], result[swapIndex]] = [result[swapIndex], result[index]]
  }
  return result
}

function distractors(answer: string, pool: string[], random: () => number): string[] {
  return shuffled([answer, ...shuffled([...new Set(pool.filter((item) => item !== answer))], random).slice(0, 2)], random)
}

function questionFor(activity: ActivityMode, difficulty: Difficulty, random: () => number): SafariQuestion {
  const shape = pick(shapeNames, random)
  const object = pick(objects, random)
  const answerForObject = object.shape
  const id = `${activity}-${Math.floor(random() * 1_000_000_000).toString(36)}`

  if (activity === 'name') {
    const options = shuffled([
      shape,
      ...shuffled(shapeNames.filter((candidate) => candidate !== shape), random).slice(0, 3),
    ], random)
    return { id, activity, prompt: `Find the ${shape.toLowerCase()}.`, correctAnswer: shape, options, explanation: `You found the ${shape.toLowerCase()}!`, difficulty }
  }
  if (activity === 'sides') {
    const askCorners = random() >= 0.5
    const answer = String(askCorners ? shapeGeometry[shape].corners : shapeGeometry[shape].sides)
    return { id, activity, prompt: `How many ${askCorners ? 'corners' : 'straight sides'} does this ${shape.toLowerCase()} have?`, shape, correctAnswer: answer, options: distractors(answer, ['0', '1', '2', '3', '4', '10'], random), explanation: `${shape}s have ${answer} ${askCorners ? 'corners' : 'straight sides'}.`, difficulty }
  }
  if (activity === 'detective' || activity === 'match') {
    const matching = activity === 'detective' ? object : objects.find((item) => item.shape !== answerForObject) ?? object
    const correct = activity === 'detective' ? matching.shape : matching.shape
    const prompt = activity === 'detective'
      ? `Which 2D shape can you spot in this ${matching.name}?`
      : `Match the ${matching.name} to its 2D shape.`
    return { id, activity, prompt, objectEmoji: matching.emoji, objectName: matching.name, correctAnswer: correct, options: distractors(correct, [...shapeNames], random), explanation: `A ${matching.name} is most like a ${correct.toLowerCase()}.`, difficulty }
  }
  if (activity === 'pattern') {
    const patternDifficulty = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : 4
    const cycle = shuffled([...shapeNames], random).slice(0, patternDifficulty)
    const shown = Array.from({ length: difficulty === 'hard' ? 7 : 5 }, (_, index) => cycle[index % cycle.length])
    const correct = cycle[shown.length % cycle.length]
    return { id, activity, prompt: 'What shape comes next in the repeating pattern?', pattern: shown, correctAnswer: correct, options: distractors(correct, [...shapeNames], random), explanation: `The pattern repeats. The next shape is a ${correct.toLowerCase()}.`, difficulty }
  }
  const task = pick(buildTasks, random)
  const prompt = pick([
    `Which shape could you use for the ${task.part} of a ${task.objectName}?`,
    `Choose a shape for the ${task.part} on this ${task.objectName}.`,
  ], random)
  return { id, activity, prompt, objectEmoji: task.emoji, objectName: `${task.objectName} ${task.part}`, correctAnswer: task.answer, options: distractors(task.answer, [...shapeNames], random), explanation: `A ${task.answer.toLowerCase()} is a good shape for the ${task.part}.`, difficulty }
}

export function generateSafariQuestions({ mode, count, difficulty = 'easy', random = Math.random }: GeneratorOptions): SafariQuestion[] {
  const total = mode === 'mixed' ? count ?? 10 : count ?? 10
  if (![5, 10, 15].includes(total)) throw new Error('Choose 5, 10, or 15 questions.')
  const questions: SafariQuestion[] = []
  const seen = new Set<string>()
  const mixedModes = mode === 'mixed' && total >= activityModes.length ? shuffled([...activityModes], random) : []
  let mixedModeIndex = 0
  let attempts = 0
  while (questions.length < total && attempts < total * 30) {
    attempts += 1
    const activity = mode === 'mixed'
      ? mixedModeIndex < mixedModes.length ? mixedModes[mixedModeIndex++] : pick(activityModes, random)
      : mode
    const questionDifficulty = mode === 'mixed' && difficulty === 'hard' ? pick(['medium', 'hard'] as const, random) : difficulty
    const question = questionFor(activity, questionDifficulty, random)
    const signature = `${question.activity}|${question.prompt}|${question.shape ?? question.objectName ?? question.pattern?.join(',') ?? ''}`
    if (seen.has(signature)) continue
    seen.add(signature)
    const expectedOptions = activity === 'name' ? 4 : 3
    if (question.options.length !== expectedOptions || question.options.filter((option) => option === question.correctAnswer).length !== 1) continue
    questions.push(question)
  }
  // Some activity types have fewer unique prompt combinations than a full round.
  // Keep the session length consistent and only repeat once the unique pool is exhausted.
  while (questions.length < total) {
    const activity = mode === 'mixed' ? pick(activityModes, random) : mode
    const question = questionFor(activity, difficulty, random)
    const expectedOptions = activity === 'name' ? 4 : 3
    if (question.options.length === expectedOptions && question.options.filter((option) => option === question.correctAnswer).length === 1) questions.push(question)
  }
  if (questions.length !== total) throw new Error('Could not create a fresh set of shape questions. Please try again.')
  return mode === 'mixed' ? shuffled(questions, random) : questions
}
