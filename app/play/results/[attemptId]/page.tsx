import { notFound } from 'next/navigation'
import { demoActivities, demoQuestions, getDemoState } from '@/lib/demo'
import ResultsExperience, { type ReviewQuestion } from '@/components/quiz/ResultsExperience'

export const instant = false

export default async function Results({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params
  const state = await getDemoState()
  const attempt = state.attempts.find((item) => item.id === attemptId && item.completedAt)
  if (!attempt) notFound()
  const questions = demoQuestions[attempt.category]
  if (!questions) notFound()
  const activity = demoActivities.find((item) => item.id === attempt.activityId)
  const review = questions.map((question) => ({
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    options: question.options,
    correct_answer: question.correct_answer,
    explanation: question.explanation,
    was_correct: question.type === 'number'
      ? Number(attempt.answers[question.id]) === Number(question.correct_answer)
      : attempt.answers[question.id] === question.correct_answer,
  }))
  const elapsedSeconds = Math.max(0, Math.floor(
    (new Date(attempt.completedAt!).getTime() - new Date(attempt.startedAt).getTime()) / 1000,
  ))
  const timeTaken = `${Math.floor(elapsedSeconds / 60)}m ${String(elapsedSeconds % 60).padStart(2, '0')}s`

  return (
    <ResultsExperience
      activityName={activity?.title ?? 'Maths activity'}
      attemptId={attemptId}
      childId={attempt.childId}
      score={attempt.score ?? 0}
      total={questions.length}
      timeTaken={timeTaken}
      questionResults={review as ReviewQuestion[]}
    />
  )
}
