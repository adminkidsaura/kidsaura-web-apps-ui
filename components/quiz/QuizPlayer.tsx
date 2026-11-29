'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { submitAnswer } from '@/app/play/activity/[activityId]/actions'

export type Question = {
  id: string
  type: 'multiple_choice' | 'true_false' | 'number'
  prompt: string
  options: { id: string; label: string }[]
  answered: boolean
}
type Result = Awaited<ReturnType<typeof submitAnswer>>
const questionEmojis = ['🎈', '🐦', '🖍️', '🦆', '🪐', '🍎', '🐸', '⭐', '🐚', '⛵']

export default function QuizPlayer({ attemptId, questions }: { attemptId: string; questions: Question[] }) {
  const router = useRouter()
  const [list] = useState(questions)
  const [index, setIndex] = useState(0)
  const [error, setError] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const [speechUnavailable, setSpeechUnavailable] = useState(false)
  const [pending, start] = useTransition()
  const q = list[index]

  useEffect(() => () => {
    window.speechSynthesis?.cancel()
  }, [q?.id])

  if (!q) return null

  function toggleQuestionSpeech() {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setSpeechUnavailable(true)
      return
    }

    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }

    window.speechSynthesis.cancel()
    const spokenPrompt = q.prompt
      .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
    const utterance = new SpeechSynthesisUtterance(spokenPrompt)
    const voices = window.speechSynthesis.getVoices()
    const englishVoice = ['en-ie', 'en-gb', 'en-us']
      .map((language) => voices.find((voice) => voice.lang.toLowerCase().startsWith(language) && /natural|enhanced|premium|neural/i.test(voice.name))
        ?? voices.find((voice) => voice.lang.toLowerCase().startsWith(language)))
      .find((voice) => voice !== undefined)
    utterance.lang = englishVoice?.lang ?? 'en-IE'
    utterance.rate = 0.92
    utterance.pitch = 1.04
    utterance.volume = 1
    if (englishVoice) utterance.voice = englishVoice
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    setSpeechUnavailable(false)
    setSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  function send(option: string | null, num: number | null) {
    start(async () => {
      try {
        setError('')
        const result: Result = await submitAnswer(attemptId, q.id, option, num)
        if (result.finished) {
          router.push(`/play/results/${attemptId}`)
          return
        }
        setIndex((current) => current + 1)
      } catch {
        setError('Your answer was not saved. Reload the page to continue.')
      }
    })
  }

  return (
    <main className="min-h-screen bg-[#f7f5eb] px-5 py-8 text-[#263d32] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/learn" className="inline-flex items-center gap-2 text-sm font-bold text-[#557061] transition hover:text-[#20372e]">
          <span aria-hidden="true">←</span> Leave activity
        </Link>
        <div className="mt-7 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Number Garden</p>
            <p className="mt-1 text-sm font-semibold text-[#607168]">Question {index + 1} of {list.length}</p>
          </div>
          <span aria-hidden="true" className="text-4xl">🌱</span>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#dfe8dc]" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={list.length} aria-valuenow={index}>
          <div className="h-full rounded-full bg-[#70a36c] transition-[width] duration-500" style={{ width: `${(index / list.length) * 100}%` }} />
        </div>

        <section className="mt-8 border-y-2 border-[#d6dfd1] py-7 sm:py-9" aria-labelledby="question-title">
          <p className="text-sm font-bold text-[#bd6849]">Let’s think together</p>
          <div className="mt-3 flex items-start gap-4">
            <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e6eee5] text-3xl">
              {questionEmojis[index % questionEmojis.length]}
            </span>
            <h1 id="question-title" className="min-w-0 flex-1 font-serif text-3xl font-bold leading-tight text-[#20372e] sm:text-4xl">{q.prompt}</h1>
            <button
              type="button"
              onClick={toggleQuestionSpeech}
              aria-label={speaking ? 'Stop reading the question' : 'Read the question aloud'}
              aria-pressed={speaking}
              title={speaking ? 'Stop reading' : 'Listen to the question'}
              className="grid size-14 shrink-0 place-items-center rounded-full border-2 border-[#b8cdb8] bg-white text-2xl text-[#315e4f] shadow-sm transition hover:border-[#70a36c] hover:bg-[#edf5e9] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20"
            >
              <span aria-hidden="true">{speaking ? '■' : '🔊'}</span>
            </button>
          </div>
          {speechUnavailable && <p role="status" className="mt-2 text-sm text-[#873b2d]">Audio reading is not available in this browser.</p>}

          {q.type === 'number' ? (
            <form key={q.id} onSubmit={(event) => {
              event.preventDefault()
              send(null, Number(new FormData(event.currentTarget).get('answer')))
            }} className="mt-7 flex flex-col gap-3 sm:flex-row">
              <input name="answer" aria-label="Your answer" type="number" step="any" required disabled={pending} className="h-16 min-w-0 flex-1 rounded-xl border-2 border-[#c8d0c8] bg-white px-5 text-2xl font-bold outline-none focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15" />
              <button disabled={pending} className="h-16 rounded-xl bg-[#23483c] px-8 text-lg font-bold text-white transition hover:bg-[#315e4f] disabled:opacity-50">{pending ? 'Saving...' : 'Submit answer'}</button>
            </form>
          ) : (
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {q.options.map((option, optionIndex) => (
                <button key={option.id} disabled={pending} onClick={() => send(option.id, null)} className={`min-h-20 rounded-xl border-2 border-[#cbd8c9] bg-white px-4 py-4 text-2xl font-bold text-[#30483b] transition hover:-translate-y-0.5 hover:border-[#70a36c] hover:bg-[#f1f7ed] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20 disabled:translate-y-0 disabled:opacity-60 ${optionIndex === 1 ? 'sm:mt-5' : ''}`}>
                  {option.label}
                </button>
              ))}
            </div>
          )}

          {error && <p role="alert" className="mt-5 rounded-lg bg-[#fff0e8] px-4 py-3 text-sm font-semibold text-[#873b2d]">{error}</p>}
          <p aria-live="polite" className="mt-5 min-h-8 text-sm font-semibold text-[#607168]">
            {pending ? 'Saving your answer...' : 'Choose your answer to go to the next puzzle.'}
          </p>
        </section>
        <p className="mt-5 text-center text-sm text-[#718078]">Every try helps your brain grow.</p>
      </div>
    </main>
  )
}
