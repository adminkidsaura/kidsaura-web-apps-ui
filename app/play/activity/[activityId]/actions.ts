'use server'
import { demoQuestions, getDemoState, saveDemoState } from '@/lib/demo'

export async function submitAnswer(attempt: string, question: string, option: string | null, num: number | null) {
  const state = await getDemoState()
  const record = state.attempts.find((item) => item.id === attempt)
  const questions = record ? demoQuestions[record.category] : null
  const currentQuestion = questions?.find((item) => item.id === question)
  if (!record || !questions || !currentQuestion || record.completedAt) throw new Error('Could not save that answer')

  const answer = currentQuestion.type === 'number'
    ? Number.isFinite(num) ? String(num) : null
    : currentQuestion.options.find((item) => item.id === option)?.label ?? null
  if (answer === null) throw new Error('Could not save that answer')

  record.answers[question] = answer
  const finished = questions.every((item) => record.answers[item.id] !== undefined)
  if (finished) {
    record.completedAt = new Date().toISOString()
    record.score = questions.filter((item) => (
      item.type === 'number'
        ? Number(record.answers[item.id]) === Number(item.correct_answer)
        : record.answers[item.id] === item.correct_answer
    )).length
  }
  await saveDemoState(state)

  return {
    correct: answer === currentQuestion.correct_answer,
    explanation: currentQuestion.explanation,
    correct_answer: currentQuestion.correct_answer,
    finished,
  }
}
