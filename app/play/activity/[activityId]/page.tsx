import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import QuizPlayer, { type Question } from '@/components/quiz/QuizPlayer'

export default async function Activity({ searchParams }: { searchParams: Promise<{ attempt?: string }> }) {
  const { attempt } = await searchParams
  if (!attempt) redirect('/learn')
  const { supabase } = await requireUser()
  const { data } = await supabase.rpc('get_attempt_questions', { p_attempt: attempt })
  if (!data) notFound()
  const remaining = (data as Question[]).filter((q) => !q.answered)
  if (!remaining.length) redirect(`/play/results/${attempt}`)
  return <QuizPlayer key={attempt} attemptId={attempt} questions={remaining} />
}
