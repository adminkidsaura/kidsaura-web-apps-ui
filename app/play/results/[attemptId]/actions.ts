'use server'

import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'

export async function startFreshAttempt(
  _previousState: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  const previousAttemptId = formData.get('attemptId')
  if (typeof previousAttemptId !== 'string' || !previousAttemptId) {
    return { error: 'This activity could not be restarted. Return to Maths and choose an activity.' }
  }

  const { supabase } = await requireUser()
  const { data: previousAttempt, error: previousAttemptError } = await supabase
    .from('quiz_attempts')
    .select('child_id, activity_id, question_category, score')
    .eq('id', previousAttemptId)
    .single()

  if (previousAttemptError || !previousAttempt || previousAttempt.score === null) {
    return { error: 'This activity could not be restarted. Return to Maths and choose an activity.' }
  }

  const { data: attemptId, error } = await supabase.rpc('start_attempt', {
    p_child: previousAttempt.child_id,
    p_activity: previousAttempt.activity_id,
    p_category: previousAttempt.question_category ?? 'addition',
  })

  if (error || !attemptId) {
    return { error: 'We could not start a new question set. Please try again.' }
  }
  redirect(`/play/activity/${previousAttempt.activity_id}?attempt=${attemptId}`)
}
