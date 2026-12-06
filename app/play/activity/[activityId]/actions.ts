'use server'
import { requireUser } from '@/lib/auth'
import { sendParentSixthClassQuizSummary, type ParentEmailStatus } from '@/lib/email/send-quiz-summary'

export async function submitAnswer(attempt: string, question: string, option: string | null, num: number | null) {
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('submit_answer', {
    p_attempt: attempt, p_question: question, p_option: option, p_number: num,
  })
  if (error) throw new Error('Could not save that answer')
  return data as { correct: boolean; explanation: string; correct_answer: string; finished: boolean }
}

export async function beginTimedMathsAttempt(attempt: string) {
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('begin_timed_class_maths_attempt', { p_attempt: attempt })
  if (error || !data) throw new Error('Could not start the timed quiz')
  return { startedAt: data as string }
}

export async function finishTimedMathsAttempt(
  attempt: string,
  answers: { question_id: string; answer: string }[],
) {
  const { supabase, userId } = await requireUser()
  const { data, error } = await supabase.rpc('finish_timed_class_maths_attempt', {
    p_attempt: attempt,
    p_answers: answers,
  })
  if (error || !data) throw new Error('Could not submit the quiz')

  const quizResult = data as { score: number; total: number; completed_at: string }
  let parentEmailStatus: ParentEmailStatus | 'not-applicable' = 'not-applicable'
  const { data: attemptDetails, error: attemptError } = await supabase
    .from('quiz_attempts')
    .select('child_id, question_category, started_at, completed_at, score')
    .eq('id', attempt)
    .single()

  if (attemptError || !attemptDetails) {
    parentEmailStatus = 'failed'
  } else {
    const [{ data: child }, { data: authData }] = await Promise.all([
      supabase.from('child_profiles').select('display_name, grade, parent_id').eq('id', attemptDetails.child_id).single(),
      supabase.auth.getUser(),
    ])
    if (child?.grade === '6th Class') {
      parentEmailStatus = 'unavailable'
      if (child.parent_id === userId && authData.user?.email) {
        const categoryNames: Record<string, string> = {
          addition: 'Addition',
          subtraction: 'Subtraction',
          multiplication: 'Multiplication',
          division: 'Division',
          rounding: 'Rounding',
          'place-value': 'Place Value',
          'area-perimeter': 'Area and Perimeter',
          squares: 'Square Numbers',
          'mixed-test': 'Mixed Maths Test',
        }
        const duration = Math.max(0, Math.floor(
          (new Date(attemptDetails.completed_at).getTime() - new Date(attemptDetails.started_at).getTime()) / 1000,
        ))
        parentEmailStatus = await sendParentSixthClassQuizSummary({
          parentEmail: authData.user.email,
          childName: child.display_name,
          category: categoryNames[attemptDetails.question_category ?? ''] ?? 'Maths',
          score: attemptDetails.score ?? quizResult.score,
          total: quizResult.total,
          timeTaken: `${Math.floor(duration / 60)}m ${String(duration % 60).padStart(2, '0')}s`,
        })
      }
    }
  }

  return { ...quizResult, parentEmailStatus }
}
