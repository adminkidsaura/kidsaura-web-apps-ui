'use server'

import { redirect } from 'next/navigation'
import { createDemoId, getDemoState, saveDemoState } from '@/lib/demo'

export async function startFreshAttempt(
  _previousState: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  const previousAttemptId = formData.get('attemptId')
  if (typeof previousAttemptId !== 'string' || !previousAttemptId) {
    return { error: 'This activity could not be restarted. Return to Maths and choose an activity.' }
  }

  const state = await getDemoState()
  const previousAttempt = state.attempts.find((attempt) => attempt.id === previousAttemptId)
  if (!previousAttempt?.completedAt) {
    return { error: 'This activity could not be restarted. Return to Maths and choose an activity.' }
  }

  const attemptId = createDemoId()
  state.attempts.push({
    id: attemptId,
    childId: previousAttempt.childId,
    activityId: previousAttempt.activityId,
    category: previousAttempt.category,
    startedAt: new Date().toISOString(),
    answers: {},
  })
  state.attempts = state.attempts.slice(-5)
  await saveDemoState(state)
  redirect(`/play/activity/${previousAttempt.activityId}?attempt=${attemptId}`)
}
