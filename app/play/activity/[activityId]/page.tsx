import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import QuizPlayer, { type Question } from '@/components/quiz/QuizPlayer'
import TimedClassMathsQuiz from '@/components/quiz/TimedClassMathsQuiz'

export default async function Activity({ searchParams }: { searchParams: Promise<{ attempt?: string }> }) {
  const { attempt } = await searchParams
  if (!attempt) redirect('/learn')
  const { supabase } = await requireUser()
  const [{ data }, { data: attemptRow }] = await Promise.all([
    supabase.rpc('get_attempt_questions', { p_attempt: attempt }),
    supabase.from('quiz_attempts').select('child_id, activity_id').eq('id', attempt).single(),
  ])
  if (!data) notFound()
  const questions = data as Question[]
  if (attemptRow) {
    const [{ data: child }, { data: activity }] = await Promise.all([
      supabase.from('child_profiles').select('grade').eq('id', attemptRow.child_id).single(),
      supabase.from('activities').select('title').eq('id', attemptRow.activity_id).single(),
    ])
    const grade = child?.grade
    const timedQuestionCount = grade === '3rd Class' ? 20
      : grade === '4th Class' || grade === '5th Class' || grade === '6th Class' ? 30
        : grade === '1st Class' || grade === '2nd Class' ? 10
        : 0
    if (timedQuestionCount && activity?.title === 'Class Maths Practice'
      && questions.length === timedQuestionCount && questions.every((question) => question.type === 'number')) {
      return <TimedClassMathsQuiz key={attempt} attemptId={attempt} questions={questions} grade={grade ?? ''} />
    }
  }
  const remaining = questions.filter((q) => !q.answered)
  if (!remaining.length) redirect(`/play/results/${attempt}`)
  return <QuizPlayer key={attempt} attemptId={attempt} questions={remaining} />
}
