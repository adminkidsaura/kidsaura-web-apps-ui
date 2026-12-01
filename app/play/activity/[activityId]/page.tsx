import { notFound, redirect } from 'next/navigation'
import { demoQuestions, getDemoState } from '@/lib/demo'
import QuizPlayer, { type Question } from '@/components/quiz/QuizPlayer'

export const instant = false

export default async function Activity({ params, searchParams }: {
  params: Promise<{ activityId: string }>
  searchParams: Promise<{ attempt?: string }>
}) {
  const { activityId } = await params
  const { attempt } = await searchParams
  if (!attempt) redirect('/learn')
  const state = await getDemoState()
  const record = state.attempts.find((item) => item.id === attempt && item.activityId === activityId)
  if (!record) notFound()
  const data = demoQuestions[record.category]
  if (!data) notFound()
  const remaining = data
    .filter((question) => record.answers[question.id] === undefined)
    .map((question) => ({
      id: question.id,
      type: question.type,
      prompt: question.prompt,
      options: question.options,
      answered: false,
    })) as Question[]
  if (!remaining.length) redirect(`/play/results/${attempt}`)
  return <QuizPlayer key={attempt} attemptId={attempt} questions={remaining} />
}
