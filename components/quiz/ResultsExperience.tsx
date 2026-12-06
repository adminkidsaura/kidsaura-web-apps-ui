'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { startFreshAttempt } from '@/app/play/results/[attemptId]/actions'
import ConfettiBurst from './ConfettiBurst'

export type ReviewQuestion = {
  id: string
  type: 'multiple_choice' | 'true_false' | 'number'
  prompt: string
  options: { id: string; label: string }[]
  correct_answer: string
  explanation: string
  was_correct: boolean
}

type Feedback = { correct: boolean }
const reviewEmojis = ['🎈', '🐦', '🖍️', '🦆', '🪐', '🍎', '🐸', '⭐', '🐚', '⛵']

export default function ResultsExperience({
  activityName,
  childId,
  score,
  total,
  timeTaken,
  questionResults,
  attemptId,
  parentEmailStatus,
}: {
  activityName: string
  childId: string
  score: number
  total: number
  timeTaken: string
  questionResults: ReviewQuestion[]
  attemptId: string
  parentEmailStatus?: string
}) {
  const reviewQuestions = questionResults.filter((question) => !question.was_correct)
  const [index, setIndex] = useState(0)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [answer, setAnswer] = useState('')
  const [complete, setComplete] = useState(reviewQuestions.length === 0)
  const [restartState, restartAction, restartPending] = useActionState(startFreshAttempt, { error: '' })
  const question = reviewQuestions[index]

  function checkAnswer(value: string) {
    const correct = question.type === 'number'
      ? Number(value) === Number(question.correct_answer)
      : value.trim().toLocaleLowerCase() === question.correct_answer.trim().toLocaleLowerCase()
    setAnswer(value)
    setFeedback({ correct })
  }

  function continueReview() {
    if (index + 1 >= reviewQuestions.length) {
      setComplete(true)
      return
    }
    setIndex(index + 1)
    setAnswer('')
    setFeedback(null)
  }

  return (
    <main className="min-h-screen bg-[#f7f5eb] px-5 py-10 text-[#263d32] sm:px-8 sm:py-14">
      <ConfettiBurst overlay />
      <div className="mx-auto max-w-3xl">
        <p className="text-center text-xs font-bold uppercase tracking-[0.16em] text-[#bd6849]">{activityName} · Results</p>
        <h1 className="mt-3 text-center font-serif text-4xl font-bold sm:text-5xl">
          {score === total ? 'Wonderful work!' : 'Look how far you got!'}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center leading-7 text-[#607168]">
          {score === total ? 'You got every first try right. Your number skills are growing!' : 'Every try helps your brain grow. Let’s practise the ones that were tricky.'}
        </p>

        <section aria-label="Quiz results" className="mt-8 grid grid-cols-2 border-y-2 border-[#d6dfd1] py-6 text-center">
          <div className="border-r border-[#d6dfd1] px-3">
            <p className="font-serif text-4xl font-bold text-[#426b56]">{score}<span className="text-xl text-[#829187]">/{total}</span></p>
            <p className="mt-1 text-sm font-semibold text-[#607168]">First try score</p>
          </div>
          <div className="px-3">
            <p className="font-serif text-4xl font-bold text-[#bd6849]">{timeTaken}</p>
            <p className="mt-1 text-sm font-semibold text-[#607168]">Time taken</p>
          </div>
        </section>

        <div className="mt-5 flex justify-center">
          <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#23483c] px-6 py-3 font-bold text-white transition hover:bg-[#315e4f] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25">
            Go to Home
          </Link>
        </div>

        {parentEmailStatus === 'sent' && (
          <p role="status" className="mt-4 rounded-xl bg-[#e6f1e2] px-4 py-3 text-center text-sm font-semibold text-[#315c39]">
            A summary of this quiz was emailed to your parent.
          </p>
        )}
        {parentEmailStatus === 'not-configured' && (
          <p role="status" className="mt-4 rounded-xl bg-[#fff7df] px-4 py-3 text-center text-sm font-semibold text-[#71571e]">
            Your result is saved, but parent email updates aren’t set up yet.
          </p>
        )}
        {(parentEmailStatus === 'unavailable' || parentEmailStatus === 'failed') && (
          <p role="status" className="mt-4 rounded-xl bg-[#fff7df] px-4 py-3 text-center text-sm font-semibold text-[#71571e]">
            Your result is saved, but we couldn’t email the parent account.
          </p>
        )}

        <section aria-labelledby="answer-recap-heading" className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#cfd9cf] pb-3">
            <h2 id="answer-recap-heading" className="font-serif text-2xl font-bold">Let’s see how you did</h2>
            <p className="text-sm text-[#607168]">Your answers</p>
          </div>
          <ol className="divide-y divide-[#dce4da]">
            {questionResults.map((item, questionIndex) => (
              <li key={item.id} className="flex items-start justify-between gap-4 py-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e6eee5] text-xl">
                    {reviewEmojis[questionIndex % reviewEmojis.length]}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#77867d]">Question {questionIndex + 1}</p>
                    <p className="mt-1 leading-6 text-[#30483b]">{item.prompt}</p>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${item.was_correct ? 'bg-[#e6f1e2] text-[#315c39]' : 'bg-[#fff0e8] text-[#873b2d]'}`}>
                  {item.was_correct ? 'Correct' : 'Let’s practise'}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {!complete && question && (
          <section aria-labelledby="retry-heading" className="mt-9 border-b border-[#cfd9cf] pb-8">
            <p className="text-center text-sm font-bold text-[#bd6849]">A little extra practice · {index + 1} of {reviewQuestions.length}</p>
            <h2 id="retry-heading" className="mt-2 text-center font-serif text-2xl font-bold">Let’s try this one again</h2>
            <div className="mt-4 flex items-start justify-center gap-3">
              <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e6eee5] text-2xl">
                {reviewEmojis[index % reviewEmojis.length]}
              </span>
              <p className="text-left text-2xl font-bold leading-relaxed text-[#263d32]">{question.prompt}</p>
            </div>

            {question.type === 'number' ? (
              <form className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row" onSubmit={(event) => {
                event.preventDefault()
                checkAnswer(String(new FormData(event.currentTarget).get('answer') ?? ''))
              }}>
                <input name="answer" type="number" step="any" required aria-label="Try the answer again" value={answer} onChange={(event) => setAnswer(event.target.value)} className="h-14 min-w-0 flex-1 rounded-xl border-2 border-[#c8d0c8] bg-white px-4 text-xl font-bold outline-none focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15" />
                <button className="h-14 rounded-xl bg-[#23483c] px-7 font-bold text-white transition hover:bg-[#315e4f]">Check</button>
              </form>
            ) : (
              <div className="mx-auto mt-6 grid max-w-xl gap-3 sm:grid-cols-3">
                {question.options.map((option) => (
                  <button type="button" key={option.id} disabled={feedback?.correct} onClick={() => checkAnswer(option.label)} className="min-h-16 rounded-xl border-2 border-[#cbd8c9] bg-white px-4 py-3 text-xl font-bold text-[#30483b] transition hover:border-[#70a36c] hover:bg-[#f1f7ed] disabled:border-[#70a36c] disabled:bg-[#e6f1e2] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20">
                    {option.label}
                  </button>
                ))}
              </div>
            )}

            {feedback && (
              <div aria-live="polite" className={`mx-auto mt-5 max-w-xl rounded-xl px-5 py-4 ${feedback.correct ? 'bg-[#e6f1e2] text-[#315c39]' : 'bg-[#fff0e8] text-[#754a36]'}`}>
                <p className="font-bold">{feedback.correct ? 'That’s it! 🌟' : 'Not quite yet. Let’s look together.'}</p>
                <p className="mt-2 leading-6">{question.explanation}</p>
                {feedback.correct ? (
                  <button type="button" onClick={continueReview} className="mt-4 min-h-11 rounded-full bg-[#23483c] px-5 py-2 font-bold text-white transition hover:bg-[#315e4f]">
                    {index + 1 === reviewQuestions.length ? 'Finish practice' : 'Next one'} <span aria-hidden="true" className="ml-1">→</span>
                  </button>
                ) : (
                  <button type="button" onClick={() => { setFeedback(null); setAnswer('') }} className="mt-4 rounded-full border border-[#a97d68] px-5 py-2 text-sm font-bold text-[#754a36] transition hover:bg-white/60">
                    Try again
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {complete && (
          <section className="relative isolate mt-10 overflow-hidden py-12 text-center" aria-live="polite">
            <div className="relative z-10">
              <span aria-hidden="true" className="text-6xl">🌟</span>
              <h2 className="mt-3 font-serif text-3xl font-bold">You did brilliant work!</h2>
              <p className="mx-auto mt-2 max-w-md leading-7 text-[#607168]">You kept practising until you understood every puzzle. Give yourself a big smile!</p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <form action={restartAction}>
                  <input type="hidden" name="attemptId" value={attemptId} />
                  <button type="submit" disabled={restartPending} className="rounded-full bg-[#23483c] px-6 py-3 font-bold text-white transition hover:bg-[#315e4f] disabled:cursor-wait disabled:opacity-60">
                    {restartPending ? 'Starting a new set...' : 'Start a new set'}
                  </button>
                </form>
                <Link href={`/learn/maths?child=${childId}`} className="rounded-full border border-[#b8c5bb] bg-white/70 px-6 py-3 font-bold text-[#30483b] transition hover:bg-white">Back to Maths</Link>
                <Link href="/learn" className="rounded-full border border-[#b8c5bb] bg-white/70 px-6 py-3 font-bold text-[#30483b] transition hover:bg-white">Choose a subject</Link>
              </div>
              {restartState.error && <p role="alert" className="mt-4 text-sm font-semibold text-[#873b2d]">{restartState.error}</p>}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
