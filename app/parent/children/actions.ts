'use server'
import { revalidatePath } from 'next/cache'
import { createDemoId, createDefaultGarage, getDemoState, saveDemoState } from '@/lib/demo'
import { childSchema } from '@/lib/validation'

export async function addChild(form: FormData) {
  const child = childSchema.parse(Object.fromEntries(form))
  const state = await getDemoState()
  if (state.children.length >= 5) throw new Error('The demo supports up to five profiles')
  const id = createDemoId()
  state.children.push({ id, ...child })
  state.garages[id] = createDefaultGarage()
  await saveDemoState(state)
  revalidatePath('/parent/children')
}

export async function deleteChild(form: FormData) {
  const id = String(form.get('id'))
  const state = await getDemoState()
  state.children = state.children.filter((child) => child.id !== id)
  delete state.garages[id]
  state.attempts = state.attempts.filter((attempt) => attempt.childId !== id)
  await saveDemoState(state)
  revalidatePath('/parent/children')
  revalidatePath('/parent/dashboard')
}
