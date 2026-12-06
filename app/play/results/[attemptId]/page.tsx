import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import ResultsExperience, { type ReviewQuestion } from '@/components/quiz/ResultsExperience'

export default async function Results({ params, searchParams }: {
  params: Promise<{ attemptId: string }>
  searchParams: Promise<{ email?: string }>
}) {
  const [{ attemptId }, { email }] = await Promise.all([params, searchParams])
  const { supabase } = await requireUser()
  const { data: a } = await supabase
    .from('quiz_attempts').select('child_id, activity_id, score, question_ids, started_at, completed_at').eq('id', attemptId).single()
  if (!a || a.score === null) notFound()

  const [{ data: activity }, { data: review, error: reviewError }] = await Promise.all([
    supabase.from('activities').select('title').eq('id', a.activity_id).single(),
    supabase.rpc('get_attempt_review', { p_attempt: attemptId }),
  ])
  if (reviewError) throw new Error('Could not load the quiz review')

  const elapsedSeconds = Math.max(0, Math.floor(
    (new Date(a.completed_at).getTime() - new Date(a.started_at).getTime()) / 1000,
  ))
  const timeTaken = `${Math.floor(elapsedSeconds / 60)}m ${String(elapsedSeconds % 60).padStart(2, '0')}s`

  return (
    <ResultsExperience
      activityName={activity?.title.replace(': Junior Infants', '') ?? 'Maths activity'}
      attemptId={attemptId}
      childId={a.child_id}
      score={a.score}
      total={a.question_ids.length}
      timeTaken={timeTaken}
      questionResults={(review ?? []) as ReviewQuestion[]}
      parentEmailStatus={email}
    />
  )
}
