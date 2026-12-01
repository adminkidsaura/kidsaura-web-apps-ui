import { randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'

export const demoCookieName = 'kidsaura-demo'

export type DemoChild = {
  id: string
  display_name: string
  grade: string
}

export type DemoQuestion = {
  id: string
  type: 'multiple_choice' | 'true_false' | 'number'
  prompt: string
  options: { id: string; label: string }[]
  correct_answer: string
  explanation: string
}

export type DemoAttempt = {
  id: string
  childId: string
  activityId: string
  category: string
  startedAt: string
  completedAt?: string
  answers: Record<string, string>
  score?: number
}

export type DemoGarage = {
  balance: number
  selected_car: string
  unlocked_cars: string[]
  selected_customizations: Record<string, string>
  unlocked_options: { category: string; option_id: string }[]
}

export type DemoState = {
  children: DemoChild[]
  garages: Record<string, DemoGarage>
  attempts: DemoAttempt[]
  activeRound: { id: string; childId: string } | null
}

export const demoActivities = [
  { id: 'demo-counting', title: 'Number Garden', difficulty: 'foundation', topic_id: 'topic-counting' },
  { id: 'demo-addition', title: 'Add It Up', difficulty: 'foundation', topic_id: 'topic-addition' },
  { id: 'demo-subtraction', title: 'Take Away', difficulty: 'foundation', topic_id: 'topic-subtraction' },
]

export const demoTopics = [
  { id: 'topic-counting', slug: 'counting' },
  { id: 'topic-addition', slug: 'addition' },
  { id: 'topic-subtraction', slug: 'subtraction' },
]

export const demoQuestions: Record<string, DemoQuestion[]> = {
  counting: [
    {
      id: 'counting-1', type: 'multiple_choice', prompt: 'How many apples are there? 🍎 🍎 🍎',
      options: [{ id: 'two', label: '2' }, { id: 'three', label: '3' }, { id: 'four', label: '4' }],
      correct_answer: '3', explanation: 'Count each apple once: there are 3 apples.',
    },
    {
      id: 'counting-2', type: 'true_false', prompt: 'The number after 5 is 6.',
      options: [{ id: 'true', label: 'True' }, { id: 'false', label: 'False' }],
      correct_answer: 'True', explanation: 'When we count on from 5, the next number is 6.',
    },
    {
      id: 'counting-3', type: 'number', prompt: 'Count on: 3, 4, 5, ___.', options: [],
      correct_answer: '6', explanation: 'The number after 5 is 6.',
    },
  ],
  addition: [
    {
      id: 'addition-1', type: 'multiple_choice', prompt: 'What is 2 + 3?',
      options: [{ id: 'four', label: '4' }, { id: 'five', label: '5' }, { id: 'six', label: '6' }],
      correct_answer: '5', explanation: 'Two and three more make 5.',
    },
    {
      id: 'addition-2', type: 'true_false', prompt: '4 + 1 = 5.',
      options: [{ id: 'true', label: 'True' }, { id: 'false', label: 'False' }],
      correct_answer: 'True', explanation: 'One more than 4 is 5.',
    },
    {
      id: 'addition-3', type: 'number', prompt: 'What is 6 + 2?', options: [],
      correct_answer: '8', explanation: 'Six plus two equals 8.',
    },
  ],
  subtraction: [
    {
      id: 'subtraction-1', type: 'multiple_choice', prompt: 'What is 5 - 2?',
      options: [{ id: 'two', label: '2' }, { id: 'three', label: '3' }, { id: 'four', label: '4' }],
      correct_answer: '3', explanation: 'Take two away from five and 3 remain.',
    },
    {
      id: 'subtraction-2', type: 'true_false', prompt: '7 - 3 = 4.',
      options: [{ id: 'true', label: 'True' }, { id: 'false', label: 'False' }],
      correct_answer: 'True', explanation: 'Seven take away three leaves 4.',
    },
    {
      id: 'subtraction-3', type: 'number', prompt: 'What is 9 - 5?', options: [],
      correct_answer: '4', explanation: 'Nine take away five leaves 4.',
    },
  ],
}

export const demoCars = { starter: 0, bluebird: 25, sunshine: 60, plum: 120 } as const

export const demoCustomOptions: Record<string, Record<string, number>> = {
  wheels: { classic: 0, sparkle: 15, flower: 20, rainbow: 30 },
  windows: { sky: 0, mint: 10, violet: 20, sunset: 25 },
  sticker: { none: 0, star: 10, flower: 15, rainbow: 20 },
  accessory: { none: 0, bow: 20, flag: 25, antenna: 30 },
}

export function createDemoId() {
  return randomUUID()
}

export function createDefaultGarage(): DemoGarage {
  const unlocked = [
    { category: 'wheels', option_id: 'classic' },
    { category: 'windows', option_id: 'sky' },
    { category: 'sticker', option_id: 'none' },
    { category: 'accessory', option_id: 'none' },
  ]
  return {
    balance: 35,
    selected_car: 'starter',
    unlocked_cars: ['starter'],
    selected_customizations: { wheels: 'classic', windows: 'sky', sticker: 'none', accessory: 'none' },
    unlocked_options: unlocked,
  }
}

export function createDefaultDemoState(): DemoState {
  const child = { id: 'demo-learner', display_name: 'Ava', grade: 'Junior Infants' }
  return {
    children: [child],
    garages: { [child.id]: createDefaultGarage() },
    attempts: [],
    activeRound: null,
  }
}

function parseDemoState(value: unknown): DemoState | null {
  if (!value || typeof value !== 'object') return null
  const state = value as Partial<DemoState>
  if (!Array.isArray(state.children) || !Array.isArray(state.attempts) || !state.garages || typeof state.garages !== 'object') return null
  return {
    children: state.children.filter((child): child is DemoChild => (
      !!child && typeof child.id === 'string' && typeof child.display_name === 'string' && typeof child.grade === 'string'
    )),
    garages: state.garages as Record<string, DemoGarage>,
    attempts: state.attempts.filter((attempt): attempt is DemoAttempt => (
      !!attempt && typeof attempt.id === 'string' && typeof attempt.childId === 'string'
      && typeof attempt.activityId === 'string' && typeof attempt.category === 'string'
      && !!attempt.answers && typeof attempt.answers === 'object'
    )),
    activeRound: state.activeRound && typeof state.activeRound.id === 'string' && typeof state.activeRound.childId === 'string'
      ? state.activeRound
      : null,
  }
}

export async function getDemoState(): Promise<DemoState> {
  const store = await cookies()
  const raw = store.get(demoCookieName)?.value
  if (!raw) return createDefaultDemoState()
  try {
    return parseDemoState(JSON.parse(raw)) ?? createDefaultDemoState()
  } catch {
    return createDefaultDemoState()
  }
}

export async function saveDemoState(state: DemoState) {
  const store = await cookies()
  store.set(demoCookieName, JSON.stringify(state), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24,
  })
}

export async function resetDemoState() {
  await saveDemoState(createDefaultDemoState())
}