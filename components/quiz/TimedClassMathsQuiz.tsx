'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { beginTimedMathsAttempt, finishTimedMathsAttempt } from '@/app/play/activity/[activityId]/actions'
import type { Question } from './QuizPlayer'

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export default function TimedClassMathsQuiz({ attemptId, questions, grade }: { attemptId: string; questions: Question[]; grade: string }) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const totalQuestions = questions.length
  const answeredCount = questions.filter((question) => answers[question.id]?.trim()).length
  const allAnswered = answeredCount === totalQuestions

  useEffect(() => {
    if (startedAt === null) return
    const updateTime = () => setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)))
    updateTime()
    const timerId = window.setInterval(updateTime, 1000)
    return () => window.clearInterval(timerId)
  }, [startedAt])

  function startQuiz() {
    startTransition(async () => {
      try {
        setError('')
        const result = await beginTimedMathsAttempt(attemptId)
        setStartedAt(new Date(result.startedAt).getTime())
      } catch {
        setError('We could not start the timer. Please reload and try again.')
      }
    })
  }

  function finishQuiz() {
    startTransition(async () => {
      try {
        setError('')
        const result = await finishTimedMathsAttempt(attemptId, questions.map((question) => ({
          question_id: question.id,
          answer: answers[question.id],
        })))
        router.push(`/play/results/${attemptId}?email=${result.parentEmailStatus}`)
      } catch {
        setError('Your answers could not be saved. Check that every question is answered, then try again.')
      }
    })
  }

  return (
    <main className="min-h-screen bg-[#f7f5eb] px-5 py-8 text-[#263d32] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link href="/learn/maths" className="inline-flex items-center gap-2 text-sm font-bold text-[#557061] transition hover:text-[#20372e]">
          <span aria-hidden="true">←</span> Leave activity
        </Link>

        <header className="mt-7 flex flex-wrap items-end justify-between gap-5 border-b-2 border-[#d6dfd1] pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">{grade} · Maths Challenge</p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-[#20372e] sm:text-4xl">{totalQuestions}-question challenge</h1>
            <p className="mt-2 text-sm leading-6 text-[#607168]">Answer every question on this page, then finish to see your score and time.</p>
          </div>
          {startedAt !== null && (
            <div className="min-w-28 rounded-xl border-2 border-[#cbd8c9] bg-white px-4 py-2 text-center" aria-live="off">
              <p className="text-xs font-bold uppercase tracking-wide text-[#607168]">Time</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#bd6849]">{formatTime(elapsedSeconds)}</p>
            </div>
          )}
        </header>

        {startedAt === null ? (
          <section className="mt-8 rounded-2xl border border-[#cfd9cf] bg-white p-6 sm:p-8">
            <p className="leading-7 text-[#52645c]">The timer begins when you press Start. You’ll see all {totalQuestions} questions together, and your time stops when you finish.</p>
            <button type="button" onClick={startQuiz} disabled={pending} className="mt-6 min-h-14 rounded-full bg-[#23483c] px-8 py-3 text-lg font-bold text-white transition hover:bg-[#315e4f] disabled:cursor-wait disabled:opacity-60">
              {pending ? 'Starting…' : 'Start timed quiz'}
            </button>
          </section>
        ) : (
          <>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm font-semibold text-[#607168]">
              <p>{answeredCount} of {totalQuestions} answered</p>
              <p>Enter a number in each answer box.</p>
            </div>

            <ol className="mt-4 grid gap-4">
              {questions.map((question, index) => {
                const squarePrompt = question.prompt.match(/^What is (\d+) squared\?$/)
                return (
                <li key={question.id}>
                  <fieldset className="rounded-2xl border border-[#cfd9cf] bg-white p-5 sm:p-6">
                    <legend className="sr-only">Question {index + 1}</legend>
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e6eee5] text-sm font-bold text-[#426b56]">{index + 1}</span>
                      <p className="pt-1 text-lg font-bold leading-10 text-[#263d32]">
                        {squarePrompt ? <>{squarePrompt[1]}<sup className="text-[0.65em]">2</sup> =</> : question.prompt.replace(/\?$/, '')}
                      <input
                        id={`answer-${question.id}`}
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        aria-label={`Answer to question ${index + 1}`}
                        placeholder=""
                        value={answers[question.id] ?? ''}
                        onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                        disabled={pending}
                        className="mx-2 inline-block h-11 w-28 align-middle rounded-lg border-2 border-[#cbd8c9] bg-[#fffefa] px-3 text-center text-lg font-bold text-[#30483b] outline-none transition placeholder:text-[#9aa69c] focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15 disabled:opacity-60 sm:w-36"
                      />
                      </p>
                    </div>
                  </fieldset>
                </li>
                )
              })}
            </ol>

            <section className="mt-7 rounded-2xl border-t-2 border-[#d6dfd1] py-6">
              <p className="text-sm leading-6 text-[#607168]" aria-live="polite">
                {allAnswered ? `You’ve answered all ${totalQuestions} questions. Finish when you’re ready.` : `Answer ${totalQuestions - answeredCount} more question${totalQuestions - answeredCount === 1 ? '' : 's'} before finishing.`}
              </p>
              <button type="button" onClick={finishQuiz} disabled={!allAnswered || pending} className="mt-4 min-h-14 rounded-full bg-[#23483c] px-8 py-3 text-lg font-bold text-white transition hover:bg-[#315e4f] disabled:cursor-not-allowed disabled:opacity-50">
                {pending ? 'Saving your answers…' : 'Finish quiz'}
              </button>
            </section>
          </>
        )}

        {error && <p role="alert" className="mt-5 rounded-lg bg-[#fff0e8] px-4 py-3 text-sm font-semibold text-[#873b2d]">{error}</p>}
      </div>
    </main>
  )
}
