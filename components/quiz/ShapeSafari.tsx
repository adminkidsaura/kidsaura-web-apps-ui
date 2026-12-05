'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { activityModes, generateSafariQuestions, safariActivities, type ActivityMode, type Difficulty, type SafariQuestion } from '@/lib/shape-safari'
import { saveShapeSafariProgress } from '@/app/learn/maths/shapes/actions'

type SavedProgress = { stars: number; completed: ActivityMode[]; stats: Partial<Record<ActivityMode, { played: number; attempted: number; correct: number; best: number; stars: number }>>; allBonus: boolean; sound: boolean }
const emptyProgress: SavedProgress = { stars: 0, completed: [], stats: {}, allBonus: false, sound: true }
const voices = ['Amazing!', 'Fantastic!', 'Super Explorer!', 'Well done!']

function ShapeArt({ name, large = false, answerOption = false }: { name: string; large?: boolean; answerOption?: boolean }) {
  const size = large ? 'h-40 w-40 sm:h-52 sm:w-52' : answerOption ? 'h-12 w-12 sm:h-20 sm:w-20' : 'h-10 w-10'
  const fills: Record<string, string> = { Circle: '#1688f6', Square: '#34b83c', Triangle: '#ffbd18', Rectangle: '#913be0', Diamond: '#ff5964', Star: '#ffcf24', Oval: '#19a7a0', Heart: '#ff5470', Crescent: '#8b64e8' }
  const pastelFills: Record<string, string> = { Circle: '#a9dcff', Square: '#bce8c5', Triangle: '#ffe5a4', Rectangle: '#ddc5f3', Diamond: '#ffc9d0', Star: '#fff0a8', Oval: '#b5e9e3', Heart: '#ffc6d4', Crescent: '#d2c8f6' }
  const strokes: Record<string, string> = { Circle: '#0756b5', Square: '#17852a', Triangle: '#db8500', Rectangle: '#6122a4', Diamond: '#bd2635', Star: '#d38a00', Oval: '#087a76', Heart: '#b9234a', Crescent: '#5038a1' }
  const fill = (answerOption ? pastelFills : fills)[name] ?? '#ffc928'
  const stroke = strokes[name] ?? '#294c68'
  const common = { fill, stroke, strokeWidth: 5, strokeLinejoin: 'round' as const }
  return <svg className={size} viewBox="0 0 120 120" role="img" aria-label={`${name} shape`}>
    {name === 'Circle' && <circle cx="60" cy="60" r="43" {...common} />}
    {name === 'Square' && <rect x="18" y="18" width="84" height="84" rx="8" {...common} />}
    {name === 'Triangle' && <path d="M60 14 108 101H12Z" {...common} />}
    {name === 'Rectangle' && <rect x="13" y="28" width="94" height="64" rx="8" {...common} />}
    {name === 'Diamond' && <path d="M60 10 108 60 60 110 12 60Z" {...common} />}
    {name === 'Star' && <path d="m60 8 15 34 37 3-28 25 9 37-33-20-33 20 9-37L8 45l37-3Z" {...common} />}
    {name === 'Oval' && <ellipse cx="60" cy="60" rx="49" ry="34" {...common} />}
    {name === 'Heart' && <path d="M60 105 18 65C-2 43 12 15 34 15c12 0 21 7 26 17 5-10 14-17 26-17 22 0 36 28 16 50Z" {...common} />}
    {name === 'Crescent' && <path d="M90 10A50 50 0 1 0 90 110A38 50 0 0 1 90 10Z" {...common} />}
  </svg>
}

function SafariScenery() {
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    <span className="absolute left-[12%] top-[12%] h-6 w-20 rounded-full bg-white/75 blur-[1px] before:absolute before:-top-3 before:left-5 before:size-10 before:rounded-full before:bg-white/75 after:absolute after:-top-2 after:right-3 after:size-8 after:rounded-full after:bg-white/75" />
    <span className="absolute right-[8%] top-[20%] h-6 w-24 rounded-full bg-white/75 before:absolute before:-top-4 before:left-5 before:size-11 before:rounded-full before:bg-white/75 after:absolute after:-top-2 after:right-2 after:size-9 after:rounded-full after:bg-white/75" />
    <span className="absolute -bottom-[14%] -left-[8%] h-[43%] w-[75%] rounded-[50%] bg-[#86d74b]" />
    <span className="absolute -bottom-[18%] -right-[13%] h-[48%] w-[78%] rounded-[50%] bg-[#6bcf36]" />
    <span className="absolute bottom-0 h-[17%] w-full bg-gradient-to-t from-[#80d529] to-[#a5e43e]" />
    <span className="absolute bottom-[8%] left-[5%] text-2xl">🌼</span>
    <span className="absolute bottom-[8%] right-[7%] text-xl">🌿</span>
  </div>
}

export default function ShapeSafari({ childId, childName, initialProgress = emptyProgress }: { childId: string; childName: string; initialProgress?: SavedProgress }) {
  const [progress, setProgress] = useState<SavedProgress>(initialProgress)
  const [screen, setScreen] = useState<'menu' | 'question' | 'complete'>('menu')
  const [mode, setMode] = useState<ActivityMode | 'mixed'>('name')
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [questionCount, setQuestionCount] = useState(10)
  const [questions, setQuestions] = useState<SafariQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [resultMessage, setResultMessage] = useState('')
  const [sessionStars, setSessionStars] = useState(0)
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const storageKey = `kidsaura-shape-safari-${childId}`
  const question = questions[index]
  const activeActivity = mode === 'mixed' ? null : safariActivities.find((activity) => activity.id === mode)
  useEffect(() => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(progress)) } catch { /* The game remains playable without storage. */ }
    void saveShapeSafariProgress(childId, progress).catch(() => undefined)
  }, [childId, progress, storageKey])

  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current)
    window.speechSynthesis?.cancel()
  }, [])

  function speak(text: string) {
    if (!progress.sound || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const spokenText = text.replace(/[🔵🟦🔺▭]/gu, 'shape').trim()
    const utterance = new SpeechSynthesisUtterance(spokenText)
    const languageOrder = ['en-ie', 'en-gb', 'en-us']
    const englishVoices = window.speechSynthesis.getVoices()
      .filter((voice) => voice.lang.toLowerCase().startsWith('en'))
      .sort((left, right) => {
        const leftIndex = languageOrder.findIndex((language) => left.lang.toLowerCase().startsWith(language))
        const rightIndex = languageOrder.findIndex((language) => right.lang.toLowerCase().startsWith(language))
        return (leftIndex < 0 ? languageOrder.length : leftIndex) - (rightIndex < 0 ? languageOrder.length : rightIndex)
      })
    const preferredVoice = englishVoices.find((voice) => /natural|enhanced|premium|neural|expressive/i.test(voice.name))
      ?? englishVoices.find((voice) => /female|samantha|moira|karen|serena|ava|zira|google/i.test(voice.name))
      ?? englishVoices[0]
    utterance.lang = preferredVoice?.lang ?? 'en-IE'
    utterance.rate = 0.96
    utterance.pitch = 1.08
    utterance.volume = 0.82
    if (preferredVoice) utterance.voice = preferredVoice
    window.speechSynthesis.speak(utterance)
  }

  function play(modeToPlay: ActivityMode | 'mixed') {
    if (advanceTimer.current) clearTimeout(advanceTimer.current)
    const generated = generateSafariQuestions({ mode: modeToPlay, count: questionCount, difficulty })
    setQuestions(generated)
    setMode(modeToPlay)
    setIndex(0)
    setCorrect(0)
    setSelected(null)
    setSessionStars(0)
    setResultMessage('')
    setScreen('question')
  }

  function answer(value: string) {
    if (!question || selected !== null) return
    window.speechSynthesis?.cancel()
    const isRight = value === question.correctAnswer
    setSelected(value)
    setResultMessage(isRight ? voices[index % voices.length] : 'That was a good try! Let’s learn it together.')
    if (isRight) {
      setCorrect((value) => value + 1)
      setSessionStars((value) => value + 1)
    }
    advanceTimer.current = setTimeout(() => advance(isRight), 950)
  }

  function advance(wasCorrect: boolean) {
    if (index + 1 < questions.length) {
      setIndex((value) => value + 1)
      setSelected(null)
      setResultMessage('')
      return
    }
    const finishedMode = mode === 'mixed' ? null : mode
    const allCompleted = finishedMode ? [...new Set([...progress.completed, finishedMode])] : progress.completed
    const getsAllBonus = allCompleted.length === activityModes.length && !progress.allBonus
    const bonus = 2 + (getsAllBonus ? 5 : 0)
    const finalCorrect = correct + (wasCorrect ? 1 : 0)
    const updatedProgress: SavedProgress = (() => {
      const previous = progress
      const current = finishedMode ? previous.stats[finishedMode] : undefined
      return {
        ...previous,
        stars: previous.stars + finalCorrect + bonus,
        completed: allCompleted,
        allBonus: previous.allBonus || getsAllBonus,
        stats: finishedMode ? {
          ...previous.stats,
          [finishedMode]: {
            played: (current?.played ?? 0) + 1,
            attempted: (current?.attempted ?? 0) + questions.length,
            correct: (current?.correct ?? 0) + finalCorrect,
            best: Math.max(current?.best ?? 0, finalCorrect),
            stars: (current?.stars ?? 0) + finalCorrect + 2 + (getsAllBonus ? 5 : 0),
          },
        } : previous.stats,
      }
    })()
    setProgress(updatedProgress)
    setSessionStars((value) => value + bonus)
    setScreen('complete')
  }

  function backToMenu() {
    if (advanceTimer.current) clearTimeout(advanceTimer.current)
    window.speechSynthesis?.cancel()
    setScreen('menu')
  }

  function toggleSound() {
    if (progress.sound) window.speechSynthesis?.cancel()
    setProgress((previous) => ({ ...previous, sound: !previous.sound }))
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#effbff] px-4 py-5 text-[#24435b] sm:px-7 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-white/80 bg-white/80 px-4 py-3 shadow-lg sm:px-6">
          <div className="flex items-center gap-3">
            <Link href={`/learn/maths?child=${childId}`} aria-label="Back to Maths" className="grid size-12 place-items-center rounded-2xl bg-[#e9f2f7] text-2xl font-bold transition hover:bg-[#d9eaf4]">←</Link>
            <div><p className="font-serif text-2xl font-black leading-tight text-[#24516c] sm:text-3xl">Shape Safari!</p><p className="text-sm font-bold text-[#557187]">Shapes &amp; Geometry · {childName}</p></div>
          </div>
          <div className="flex items-center gap-2">
            <span aria-live="polite" className="rounded-full bg-[#fff0ba] px-4 py-2 text-lg font-black text-[#85520b]">⭐ {progress.stars}</span>
            <button type="button" onClick={toggleSound} aria-label={progress.sound ? 'Turn sound off' : 'Turn sound on'} aria-pressed={progress.sound} className="grid size-12 place-items-center rounded-full bg-[#e9f2f7] text-xl">{progress.sound ? '🔊' : '🔇'}</button>
          </div>
        </header>

        {screen === 'menu' && <>
          <section className="mt-6 flex flex-col items-center justify-between gap-4 rounded-[2rem] border-2 border-white/80 bg-white/85 px-5 py-5 shadow-sm sm:flex-row sm:px-8">
            <div><h1 className="font-serif text-2xl font-black sm:text-3xl">Hello Explorer!</h1><p className="mt-1 text-lg font-semibold text-[#557187]">Let&apos;s play with shapes!</p></div>
            <label className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 font-bold shadow-sm">Level <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)} className="rounded-xl border-2 border-[#d6e5ed] bg-[#f7fcff] px-3 py-2"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
          </section>
          <section aria-label="Shape Safari activities" className="mt-6 grid gap-4 xl:grid-cols-2">
            {safariActivities.map((activity, activityIndex) => {
              const stats = progress.stats[activity.id]
              const samplePrompt = ['Find the square.', 'How many sides does this shape have?', 'Match the shape to the right object.', 'What comes next?', 'Find the rectangle.', 'Build something with shapes!'][activityIndex]
              return <button key={activity.id} type="button" onClick={() => play(activity.id)} className="group relative isolate min-h-[330px] overflow-hidden rounded-[1.4rem] border-2 border-[#54c4f4] bg-gradient-to-b from-[#58c9f5] via-[#c9f1ff] to-[#f3f5b1] p-4 text-left shadow-md transition hover:-translate-y-1 hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-[#3984b6]/40 sm:min-h-[380px] sm:p-5">
                <SafariScenery />
                <span className="relative z-10 mx-auto flex w-fit max-w-full items-center gap-2 rounded-full bg-gradient-to-r from-[#5526aa] to-[#7040cb] px-5 py-2 text-center font-serif text-lg font-black text-white shadow-md sm:text-xl"><span>{String.fromCharCode(65 + activityIndex)}.</span>{activity.title}</span>
                <span className="relative z-10 mx-auto mt-3 block w-fit max-w-full rounded-full border border-[#f1dca7] bg-[#fff6df] px-5 py-2 text-center text-base font-black text-[#20252b] shadow sm:text-lg">{samplePrompt}</span>
                <span className="relative z-10 mt-3 flex min-h-32 items-center justify-center gap-4 sm:min-h-40">
                  {activity.id === 'name' && <ShapeArt name={['Circle', 'Square', 'Triangle', 'Rectangle'][activityIndex % 4]} large />}
                  {activity.id === 'sides' && <ShapeArt name="Triangle" large />}
                  {activity.id === 'detective' && <span className="text-7xl" aria-hidden="true">🕰️</span>}
                  {activity.id === 'match' && <><span className="text-6xl" aria-hidden="true">🚪</span><span className="text-3xl font-black">···</span><ShapeArt name="Rectangle" large /></>}
                  {activity.id === 'pattern' && <span className="flex items-center gap-1" aria-hidden="true"><ShapeArt name="Circle" /><ShapeArt name="Triangle" /><ShapeArt name="Circle" /><span className="text-3xl font-black">?</span></span>}
                  {activity.id === 'builder' && <span className="text-7xl" aria-hidden="true">🏠</span>}
                </span>
                <span className="relative z-10 mx-auto mt-2 flex w-fit items-center justify-center gap-2 rounded-2xl border-2 border-[#ded4c2] bg-[#fffdf7] px-4 py-2 text-lg font-black text-[#253647] shadow-lg transition group-hover:scale-[1.03]">{stats?.played ? `⭐ ${stats.stars} stars` : 'Play this game'} <span aria-hidden="true">→</span></span>
                <span className="relative z-10 mt-1 block text-center text-xs font-bold text-[#375935]">{stats?.played ? `${stats.played} plays · ${stats.attempted ? Math.round((stats.correct / stats.attempted) * 100) : 0}% correct` : progress.completed.includes(activity.id) ? '✓ Explored' : 'Tap to start your game'}</span>
              </button>
            })}
          </section>
          <section className="mt-6 rounded-[2rem] border-2 border-white bg-[#fff3cb] p-5 shadow-sm sm:flex sm:items-center sm:justify-between sm:px-8"><div><h2 className="font-serif text-2xl font-black">Safari mix-up!</h2><p className="mt-1 font-semibold text-[#765b2b]">A little bit of every shape game, all mixed together.</p></div><div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-0"><label className="font-bold">Questions <select value={questionCount} onChange={(event) => setQuestionCount(Number(event.target.value))} className="ml-2 rounded-xl border-2 border-[#e4d59e] bg-white px-3 py-2"><option value={5}>5</option><option value={10}>10</option><option value={15}>15</option></select></label><button type="button" onClick={() => play('mixed')} className="min-h-14 rounded-2xl bg-[#ff9f31] px-7 text-lg font-black text-[#54300d] shadow transition hover:bg-[#ffb24c] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#9b6122]/30">PLAY MIXED GAME ✨</button></div></section>
          <p className="mt-4 text-center text-sm font-semibold text-[#557187]">{progress.completed.length}/6 games explored · Stars and progress are saved to this player&apos;s profile.</p>
        </>}

        {screen === 'question' && question && <section className="relative isolate mx-auto mt-7 max-w-5xl overflow-hidden rounded-[1.4rem] border-2 border-[#54c4f4] bg-gradient-to-b from-[#58c9f5] via-[#d2f3ff] to-[#eef4b5] p-4 shadow-xl sm:p-7">
          <SafariScenery />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3"><button type="button" onClick={backToMenu} className="rounded-xl border border-white/80 bg-white/90 px-4 py-3 font-black text-[#34526a] shadow">← Menu</button><div className="rounded-full bg-gradient-to-r from-[#5526aa] to-[#7040cb] px-5 py-2 text-center font-serif text-lg font-black text-white shadow-md">{activeActivity?.title ?? 'Safari Mix-up!'}</div><span className="rounded-full bg-[#fff3cb] px-4 py-2 font-black text-[#85520b] shadow">⭐ {progress.stars + sessionStars}</span></div>
          <div className="relative z-10 mx-auto mt-3 h-3 max-w-3xl overflow-hidden rounded-full border border-white/80 bg-white/75" role="progressbar" aria-label="Question progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index + 1}><div className="h-full rounded-full bg-[#55bf4b] transition-all" style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div>
          <div className="relative z-10 mx-auto mt-4 flex max-w-3xl items-center gap-2 rounded-full border border-[#f1dca7] bg-[#fff6df] px-4 py-3 shadow-md sm:px-7"><h1 className="flex-1 text-center font-serif text-xl font-black leading-tight text-[#20252b] sm:text-2xl">{question.prompt}</h1><button onClick={() => speak(question.prompt)} type="button" aria-label="Read the question aloud" className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-xl shadow-sm">🔊</button></div>
          {(question.shape || question.objectEmoji || question.pattern) && <div className="relative z-10 my-4 flex min-h-48 flex-wrap items-center justify-center gap-2 rounded-3xl bg-white/20 p-3 sm:min-h-56 sm:gap-6" aria-label="Question picture">
            {question.shape && <ShapeArt name={question.shape} large />}
            {question.objectEmoji && <span className="text-7xl drop-shadow sm:text-8xl" role="img" aria-label={question.objectName}>{question.objectEmoji}</span>}
            {question.pattern && <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-3">{question.pattern.map((shape, itemIndex) => <span key={`${shape}-${itemIndex}`} className="grid size-11 place-items-center rounded-xl border border-white bg-white/90 shadow sm:size-14"><ShapeArt name={shape} /></span>)}<span className="grid size-11 place-items-center rounded-xl border-2 border-dashed border-sky-500 bg-white/80 text-3xl font-black text-sky-700 sm:size-14">?</span></div>}
          </div>}
          <div className={`relative z-10 mx-auto mt-4 grid max-w-3xl gap-2 sm:gap-4 ${question.activity === 'name' ? 'grid-cols-4' : 'grid-cols-1 sm:grid-cols-3'}`}>
            {question.options.map((option, optionIndex) => {
              const isShapeOption = ['Circle', 'Square', 'Triangle', 'Rectangle', 'Diamond', 'Star', 'Oval', 'Heart', 'Crescent'].includes(option)
              const isFindShape = question.activity === 'name' && isShapeOption
              const tint = ['border-sky-200 bg-sky-50', 'border-rose-200 bg-rose-50', 'border-amber-200 bg-amber-50', 'border-violet-200 bg-violet-50'][optionIndex % 4]
              const answerStyle = selected === option
                ? option === question.correctAnswer ? 'border-emerald-500 bg-emerald-100' : 'border-rose-400 bg-rose-100'
                : selected !== null && option === question.correctAnswer ? 'border-emerald-500 bg-emerald-100'
                  : isFindShape ? tint : 'border-[#ded4c2] bg-[#fffdf7]'
              return <button key={option} type="button" aria-label={`Choose the ${option.toLowerCase()}`} disabled={selected !== null} onFocus={() => speak(option)} onClick={() => answer(option)} className={`flex items-center justify-center rounded-2xl border-2 font-black text-[#20252b] shadow-[0_4px_0_#cfbd9d] transition hover:-translate-y-0.5 hover:shadow-[0_6px_0_#cfbd9d] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#3984b6]/40 disabled:cursor-default disabled:opacity-95 ${isFindShape ? 'aspect-square min-h-0 p-1' : 'min-h-[4.5rem] px-4 py-3 text-xl'} ${!isFindShape && isShapeOption ? 'sm:min-h-32' : ''} ${answerStyle}`}>{isShapeOption ? <ShapeArt name={option} answerOption={isFindShape} /> : option}</button>
            })}
          </div>
          <div className="relative z-10 mx-auto mt-3 min-h-14 max-w-3xl" aria-live="polite">{selected !== null && <p className={`rounded-2xl px-4 py-3 text-center font-bold ${selected === question.correctAnswer ? 'bg-[#e2f8e6]/95 text-[#23683a]' : 'bg-[#fff4dd]/95 text-[#765b2b]'}`}>{resultMessage} {selected !== question.correctAnswer && question.explanation}</p>}</div>
        </section>}

        {screen === 'complete' && <section className="mx-auto mt-10 max-w-2xl rounded-[2rem] border-4 border-white bg-white/90 px-6 py-10 text-center shadow-xl sm:px-12"><div className="animate-bounce text-7xl" aria-hidden="true">🎉</div><p className="mt-3 font-bold uppercase tracking-widest text-[#5b829a]">Safari complete!</p><h1 className="mt-2 font-serif text-4xl font-black">Super Explorer!</h1><p className="mt-3 text-lg font-semibold text-[#557187]">You got {correct} out of {questions.length} questions right ({Math.round((correct / questions.length) * 100)}%).</p><p className="mt-4 text-4xl font-black text-[#a36b13]">⭐ +{sessionStars} stars</p><p className="mt-2 font-semibold text-[#557187]">Every shape you explore helps your brain grow.</p><div className="mt-7 flex flex-wrap justify-center gap-3"><button type="button" onClick={() => play(mode)} className="min-h-14 rounded-2xl bg-[#317b56] px-6 font-black text-white">Play Again</button><button type="button" onClick={backToMenu} className="min-h-14 rounded-2xl bg-[#e9f2f7] px-6 font-black text-[#31536a]">Try Another Game</button><Link href={`/learn/maths?child=${childId}`} className="inline-flex min-h-14 items-center rounded-2xl bg-[#fff0ba] px-6 font-black text-[#745013]">Back to Maths</Link></div></section>}
      </div>
    </main>
  )
}
