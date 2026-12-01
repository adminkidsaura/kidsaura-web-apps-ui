'use server'
import { redirect } from 'next/navigation'
import { createDemoId, demoActivities, demoQuestions, getDemoState, saveDemoState } from '@/lib/demo'

export async function startQuiz(childId: string, activityId: string, category: string) {
  const state = await getDemoState()
  if (!state.children.some((child) => child.id === childId)
    || !demoActivities.some((activity) => activity.id === activityId)
    || !demoQuestions[category]) throw new Error('Could not start this quiz')

  const attemptId = createDemoId()
  state.attempts = [
    ...state.attempts.filter((attempt) => !attempt.completedAt),
    { id: attemptId, childId, activityId, category, startedAt: new Date().toISOString(), answers: {} },
  ].slice(-5)
  await saveDemoState(state)
  redirect(`/play/activity/${activityId}?attempt=${attemptId}`)
}
