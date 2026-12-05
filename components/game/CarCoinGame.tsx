'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { finishCarGameRound, purchaseCarGameCar, saveCarGameCustomization, startCarGameRound } from '@/app/play/actions'
import { itemTouchesCar } from './collision'
import DrivingScene from './DrivingScene'
import { getProgressSpeed, getSpeedStage, START_PROGRESS_SPEED, type SpeedStage } from './game-speed'
import GarageCarViewer from './GarageCarViewer'

type RoadItem = {
  id: number
  lane: number
  y: number
  kind: 'coin' | 'cone'
  state: 'moving' | 'collected' | 'hit'
  effectAt: number
}

const CARS = [
  { id: 'starter', name: 'Cherry', price: 0, body: '#f06469', stroke: '#b93248', glass: '#a9e3eb' },
  { id: 'bluebird', name: 'Bluebird', price: 25, body: '#4d9ed1', stroke: '#286b9c', glass: '#c4f1ed' },
  { id: 'sunshine', name: 'Sunshine', price: 60, body: '#f5bc3d', stroke: '#c8881d', glass: '#b9eced' },
  { id: 'plum', name: 'Plum', price: 120, body: '#a878c6', stroke: '#704493', glass: '#c5e8f1' },
] as const
type CarId = typeof CARS[number]['id']
type CustomCategory = 'wheels' | 'windows' | 'sticker' | 'accessory'
type GarageTab = 'paint' | CustomCategory

const GARAGE_TABS: { id: GarageTab; label: string; icon: string }[] = [
  { id: 'paint', label: 'Paint', icon: '🎨' },
  { id: 'wheels', label: 'Wheels', icon: '⚙️' },
  { id: 'windows', label: 'Windows', icon: '🪟' },
  { id: 'sticker', label: 'Stickers', icon: '⭐' },
  { id: 'accessory', label: 'Extras', icon: '🎀' },
]

const CUSTOM_OPTIONS: Record<CustomCategory, { id: string; name: string; price: number; icon: string; color?: string }[]> = {
  wheels: [
    { id: 'classic', name: 'Classic', price: 0, icon: '⚫' },
    { id: 'sparkle', name: 'Sparkle', price: 15, icon: '✨' },
    { id: 'flower', name: 'Flower', price: 20, icon: '🌼' },
    { id: 'rainbow', name: 'Rainbow', price: 30, icon: '🌈' },
  ],
  windows: [
    { id: 'sky', name: 'Sky blue', price: 0, icon: '🩵', color: '#a9e3eb' },
    { id: 'mint', name: 'Mint', price: 10, icon: '💚', color: '#9de3c0' },
    { id: 'violet', name: 'Violet', price: 20, icon: '💜', color: '#c4a4e8' },
    { id: 'sunset', name: 'Sunset', price: 25, icon: '🧡', color: '#ffb37b' },
  ],
  sticker: [
    { id: 'none', name: 'No sticker', price: 0, icon: '➖' },
    { id: 'star', name: 'Star', price: 10, icon: '⭐' },
    { id: 'flower', name: 'Flower', price: 15, icon: '🌸' },
    { id: 'rainbow', name: 'Rainbow', price: 20, icon: '🌈' },
  ],
  accessory: [
    { id: 'none', name: 'None', price: 0, icon: '➖' },
    { id: 'bow', name: 'Bow', price: 20, icon: '🎀' },
    { id: 'flag', name: 'Flag', price: 25, icon: '🚩' },
    { id: 'antenna', name: 'Antenna', price: 30, icon: '📡' },
  ],
}

export default function CarCoinGame({
  childId,
  playerName,
  initialBalance,
  initialSelectedCar,
  initialUnlockedCars,
  initialCustomizations,
  initialUnlockedOptions,
}: {
  childId: string
  playerName: string
  initialBalance: number
  initialSelectedCar: string
  initialUnlockedCars: string[]
  initialCustomizations: Record<string, string>
  initialUnlockedOptions: { category: string; option_id: string }[]
}) {
  const [lane, setLane] = useState(1)
  const [items, setItems] = useState<RoadItem[]>([])
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [playing, setPlaying] = useState(false)
  const [view, setView] = useState<'garage' | 'drive'>('garage')
  const [startPending, setStartPending] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [bumping, setBumping] = useState(false)
  const [wallet, setWallet] = useState(initialBalance)
  const [selectedCar, setSelectedCar] = useState<CarId>((initialSelectedCar as CarId) ?? 'starter')
  const [unlockedCars, setUnlockedCars] = useState<string[]>(initialUnlockedCars)
  const [garageMessage, setGarageMessage] = useState('')
  const [garagePending, setGaragePending] = useState(false)
  const [garageTab, setGarageTab] = useState<GarageTab>('paint')
  const [customizations, setCustomizations] = useState<Record<string, string>>(initialCustomizations)
  const [unlockedOptions, setUnlockedOptions] = useState(
    Array.isArray(initialUnlockedOptions) ? initialUnlockedOptions : [],
  )
  const [speedStage, setSpeedStage] = useState<SpeedStage>('Slow')
  const [progressSpeed, setProgressSpeed] = useState(START_PROGRESS_SPEED)
  const [roundEarned, setRoundEarned] = useState<number | null>(null)
  const [savingRound, setSavingRound] = useState(false)
  const [roundError, setRoundError] = useState('')
  const [startError, setStartError] = useState('')
  const itemsRef = useRef<RoadItem[]>([])
  const livesRef = useRef(3)
  const walletRoundScore = useRef(0)
  const roundIdRef = useRef<string | null>(null)
  const roundSavedRef = useRef(false)
  const roundStartTime = useRef(0)
  const itemSpeed = useRef(START_PROGRESS_SPEED)
  const laneRef = useRef(1)
  const nextId = useRef(1)
  const lastTick = useRef(0)
  const audioContext = useRef<AudioContext | null>(null)
  const touchStart = useRef<number | null>(null)
  const bumpTimer = useRef<number | null>(null)

  const playCoinSound = useCallback(() => {
    if (!soundOn || !audioContext.current) return
    const context = audioContext.current
    const now = context.currentTime
    const notes = [880, 1174]
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, now + index * 0.075)
      gain.gain.setValueAtTime(0.0001, now + index * 0.075)
      gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.075 + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.075 + 0.22)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(now + index * 0.075)
      oscillator.stop(now + index * 0.075 + 0.23)
    })
  }, [soundOn])

  const saveRound = useCallback(async () => {
    const roundId = roundIdRef.current
    if (!roundId || roundSavedRef.current) return
    roundSavedRef.current = true
    setSavingRound(true)
    setRoundError('')
    try {
      const result = await finishCarGameRound(roundId, walletRoundScore.current)
      if (result.error) throw new Error(result.error)
      setRoundEarned(result.earned)
      setWallet(result.balance)
    } catch {
      roundSavedRef.current = false
      setRoundError('Your coins could not be saved. Please try again.')
    } finally {
      setSavingRound(false)
    }
  }, [])

  const moveCar = useCallback((direction: -1 | 1) => {
    laneRef.current = Math.max(0, Math.min(2, laneRef.current + direction))
    setLane(laneRef.current)
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      if (playing) moveCar(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [moveCar, playing])

  useEffect(() => {
    if (!playing) return
    const updateSpeed = () => {
      const elapsed = (performance.now() - roundStartTime.current) / 1000
      const speed = getProgressSpeed(elapsed)
      itemSpeed.current = speed
      setProgressSpeed(speed)
      const stage = getSpeedStage(speed)
      setSpeedStage((current) => current === stage ? current : stage)
    }
    updateSpeed()
    const timer = window.setInterval(updateSpeed, 300)
    return () => window.clearInterval(timer)
  }, [playing])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    const tick = (time: number) => {
      if (!lastTick.current) lastTick.current = time
      const deltaSeconds = Math.min((time - lastTick.current) / 1000, 0.05)
      lastTick.current = time
      let collected = 0
      let lifeLosses = 0
      const nextItems = itemsRef.current
        .map((item) => {
          if (item.state !== 'moving') return item
          const y = item.y + deltaSeconds * itemSpeed.current
          const firstContact = itemTouchesCar({ lane: item.lane, progress: y, kind: item.kind }, laneRef.current)
          if (firstContact && item.kind === 'coin') collected += 1
          if (firstContact && item.kind === 'cone') lifeLosses += 1
          return {
            ...item,
            y,
            state: firstContact ? (item.kind === 'coin' ? 'collected' : 'hit') as RoadItem['state'] : item.state,
            effectAt: firstContact ? time : item.effectAt,
          }
        })
        .filter((item) => item.state !== 'moving' ? time - item.effectAt < 360 : item.y < 108)
      itemsRef.current = nextItems
      setItems(nextItems)
      if (collected) {
        walletRoundScore.current += collected
        setScore((current) => current + collected)
        playCoinSound()
      }
      if (lifeLosses) {
        const remainingLives = Math.max(0, livesRef.current - lifeLosses)
        livesRef.current = remainingLives
        setLives(remainingLives)
        setBumping(true)
        if (bumpTimer.current !== null) window.clearTimeout(bumpTimer.current)
        bumpTimer.current = window.setTimeout(() => setBumping(false), 320)
        if (remainingLives === 0) {
          setPlaying(false)
          void saveRound()
        }
      }
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(frame)
      lastTick.current = 0
    }
  }, [playing, playCoinSound, saveRound])

  useEffect(() => {
    if (!playing) return
    const spawn = () => {
      const item: RoadItem = {
        id: nextId.current++,
        lane: Math.floor(Math.random() * 3),
        y: -8,
        kind: Math.random() < 0.72 ? 'coin' : 'cone',
        state: 'moving',
        effectAt: 0,
      }
      itemsRef.current = [...itemsRef.current, item]
      setItems(itemsRef.current)
    }
    spawn()
    const timer = window.setInterval(spawn, 1150)
    return () => window.clearInterval(timer)
  }, [playing])

  async function startDriving() {
    setStartPending(true)
    setStartError('')
    setRoundError('')
    try {
      const round = await startCarGameRound(childId)
      if (!round.roundId) {
        setStartError(round.error ?? 'Could not start this drive.')
        return
      }
      const AudioContextClass = window.AudioContext
      if (AudioContextClass && !audioContext.current) audioContext.current = new AudioContextClass()
      void audioContext.current?.resume()
      roundIdRef.current = round.roundId
      roundSavedRef.current = false
      walletRoundScore.current = 0
      setRoundEarned(null)
      roundStartTime.current = performance.now()
      itemSpeed.current = START_PROGRESS_SPEED
      setProgressSpeed(START_PROGRESS_SPEED)
      setSpeedStage('Slow')
      setScore(0)
      setLives(3)
      livesRef.current = 3
      setItems([])
      itemsRef.current = []
      laneRef.current = 1
      setLane(1)
      setView('drive')
      setPlaying(true)
    } catch {
      setStartError('Could not start this drive. Check your connection and try again.')
    } finally {
      setStartPending(false)
    }
  }

  async function chooseCar(carId: CarId) {
    if (garagePending || playing) return
    setGaragePending(true)
    setGarageMessage('')
    try {
      const result = await purchaseCarGameCar(childId, carId)
      setWallet(result.balance)
      if (!result.ok) {
        setGarageMessage(result.error ?? 'Could not update your garage.')
        return
      }
      setSelectedCar(carId)
      if (!unlockedCars.includes(carId)) setUnlockedCars((current) => [...current, carId])
      setGarageMessage(`${CARS.find((car) => car.id === carId)?.name} is ready to drive!`)
    } catch {
      setGarageMessage('Could not update your garage. Check your connection and try again.')
    } finally {
      setGaragePending(false)
    }
  }

  async function chooseCustomization(category: CustomCategory, optionId: string) {
    if (garagePending || playing) return
    setGaragePending(true)
    setGarageMessage('')
    try {
      const result = await saveCarGameCustomization(childId, category, optionId)
      setWallet(result.balance)
      if (!result.ok || !result.selected_customizations || !result.unlocked_options) {
        setGarageMessage(result.error ?? 'Could not save this car change.')
        return
      }
      setCustomizations(result.selected_customizations)
      setUnlockedOptions(result.unlocked_options)
      const option = CUSTOM_OPTIONS[category].find((item) => item.id === optionId)
      setGarageMessage(`${option?.name ?? 'Car style'} saved!`)
    } catch {
      setGarageMessage('Could not save this car change. Check your connection and try again.')
    } finally {
      setGaragePending(false)
    }
  }

  async function retrySaveRound() {
    setRoundError('')
    await saveRound()
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (touchStart.current === null) return
    const delta = event.changedTouches[0].clientX - touchStart.current
    if (Math.abs(delta) > 28) moveCar(delta < 0 ? -1 : 1)
    touchStart.current = null
  }

  const selectedCarOption = CARS.find((car) => car.id === selectedCar) ?? CARS[0]
  const selectedWindowOption = CUSTOM_OPTIONS.windows.find((option) => option.id === customizations.windows)

  return (
    <section className="mx-auto w-full max-w-5xl px-4 pb-8 pt-5 sm:px-8 sm:pt-8" aria-label="Coin Collecting Car game">
      {view === 'garage' ? (
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c05c48]">{playerName}&apos;s garage</p>
              <h1 className="mt-1 font-serif text-3xl font-bold text-[#26473b] sm:text-4xl">Make your car yours!</h1>
            </div>
            <div className="rounded-2xl border-2 border-[#f1c84b] bg-[#fff9da] px-5 py-2 text-center text-[#654a13]" aria-live="polite">
              <span className="block text-[10px] font-bold uppercase tracking-wide">Your coins</span>
              <span className="text-2xl font-extrabold">🪙 {wallet}</span>
            </div>
          </div>

          <GarageCarViewer
            carName={selectedCarOption.name}
            bodyColor={selectedCarOption.body}
            trimColor={selectedCarOption.stroke}
            glassColor={selectedWindowOption?.color ?? selectedCarOption.glass}
            wheelStyle={customizations.wheels ?? 'classic'}
            sticker={customizations.sticker ?? 'none'}
            accessory={customizations.accessory ?? 'none'}
          />

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Car customizations">
            {GARAGE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={garageTab === tab.id}
                onClick={() => setGarageTab(tab.id)}
                className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition focus:outline-none focus:ring-4 focus:ring-[#527c63]/20 ${garageTab === tab.id ? 'border-[#78a96c] bg-[#eaf5e6] text-[#315e4f]' : 'border-[#d7dfd2] bg-white text-[#526b5c] hover:border-[#9bb48f]'}`}
              >
                <span aria-hidden="true">{tab.icon}</span>{tab.label}
              </button>
            ))}
          </div>

          {garageTab === 'paint' ? (
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4" role="tabpanel" aria-label="Paint colours">
              {CARS.map((car) => {
                const unlocked = unlockedCars.includes(car.id)
                const selected = selectedCar === car.id
                return (
                  <li key={car.id}>
                    <button type="button" disabled={garagePending || (unlocked && selected)} onClick={() => void chooseCar(car.id)} aria-pressed={selected} className={`grid min-h-[104px] w-full justify-items-center rounded-2xl border-2 px-3 py-2 text-center transition focus:outline-none focus:ring-4 focus:ring-[#527c63]/20 disabled:opacity-100 ${selected ? 'border-[#78a96c] bg-[#edf6e9]' : 'border-[#d7dfd2] bg-white hover:border-[#9bb48f]'}`}>
                      <span className="grid size-8 place-items-center rounded-full border-2 border-white shadow" style={{ backgroundColor: car.body }} />
                      <span className="text-xs font-extrabold text-[#30483b]">{car.name}</span>
                      <span className="text-[11px] font-semibold text-[#607168]">{selected ? 'On your car' : unlocked ? 'Use colour' : `Unlock · ${car.price} 🪙`}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4" role="tabpanel" aria-label={`${garageTab} options`}>
              {CUSTOM_OPTIONS[garageTab].map((option) => {
                const unlocked = unlockedOptions.some((item) => item?.category === garageTab && item?.option_id === option.id)
                const selected = customizations[garageTab] === option.id
                return (
                  <li key={option.id}>
                    <button type="button" disabled={garagePending || (unlocked && selected)} onClick={() => void chooseCustomization(garageTab, option.id)} aria-pressed={selected} className={`grid min-h-[104px] w-full justify-items-center rounded-2xl border-2 px-3 py-2 text-center transition focus:outline-none focus:ring-4 focus:ring-[#527c63]/20 disabled:opacity-100 ${selected ? 'border-[#78a96c] bg-[#edf6e9]' : 'border-[#d7dfd2] bg-white hover:border-[#9bb48f]'}`}>
                      <span aria-hidden="true" className="grid size-9 place-items-center rounded-full text-2xl" style={{ backgroundColor: option.color ?? '#f5f0dc' }}>{option.icon}</span>
                      <span className="text-xs font-extrabold text-[#30483b]">{option.name}</span>
                      <span className="text-[11px] font-semibold text-[#607168]">{selected ? 'On your car' : unlocked ? 'Use it' : `Unlock · ${option.price} 🪙`}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {garageMessage && <p role="status" className="mt-3 text-center text-sm font-bold text-[#426b56]">{garageMessage}</p>}
          <p className="mt-3 text-center text-xs font-medium text-[#718078]">Paint, wheels, windows and decorations are saved for {playerName}.</p>
          <button type="button" onClick={() => void startDriving()} disabled={startPending || garagePending} className="mt-5 min-h-14 w-full rounded-full bg-[#f2bd3c] px-7 py-4 text-lg font-extrabold text-[#503b12] shadow-[0_5px_0_#cf9222] transition hover:bg-[#ffd45e] active:translate-y-1 active:shadow-none disabled:opacity-60">
            {startPending ? 'Getting ready...' : 'Start Game'} <span aria-hidden="true">→</span>
          </button>
          {startError && <p role="alert" className="mt-3 text-center text-sm font-semibold text-[#873b2d]">{startError}</p>}
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c05c48]">Coin Collector</p>
              <h1 className="font-serif text-2xl font-bold text-[#26473b] sm:text-3xl">Drive, {playerName}!</h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="grid justify-items-center rounded-xl border-2 border-[#f1c84b] bg-[#fff9da] px-3 py-1 text-[#654a13]" aria-live="polite" aria-label={`Coins collected this drive: ${score}`}>
                <span className="text-[10px] font-bold uppercase tracking-wide">This drive</span>
                <span className="flex items-center gap-1 text-lg font-extrabold"><span aria-hidden="true">🪙</span>{score}</span>
              </div>
              <div className="grid justify-items-center rounded-xl border-2 border-[#e6c46f] bg-[#fffefa] px-3 py-1 text-[#654a13]" aria-live="polite" aria-label={`Saved coins: ${wallet}`}>
                <span className="text-[10px] font-bold uppercase tracking-wide">Saved</span>
                <span className="flex items-center gap-1 text-lg font-extrabold"><span aria-hidden="true">💰</span>{wallet}</span>
              </div>
              <div className="flex items-center gap-1 rounded-full border-2 border-[#f0c2be] bg-[#fff4f1] px-3 py-2" aria-live="polite" aria-label={`${lives} lives remaining`}>
                {Array.from({ length: 3 }, (_, heart) => <span key={heart} aria-hidden="true" className={`text-xl transition-opacity ${heart < lives ? 'opacity-100' : 'opacity-25 grayscale'}`}>❤️</span>)}
              </div>
              {playing && <button type="button" onClick={() => setSoundOn((enabled) => !enabled)} aria-pressed={soundOn} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'} className="grid size-11 place-items-center rounded-full border-2 border-[#cbd8c9] bg-white text-xl hover:bg-[#eff5eb]"><span aria-hidden="true">{soundOn ? '🔔' : '🔕'}</span></button>}
              {!playing && lives === 0 && roundEarned !== null && <button type="button" onClick={() => setView('garage')} className="rounded-full border-2 border-[#b8c5bb] bg-white px-4 py-2 text-sm font-bold text-[#30483b]">Garage</button>}
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[#526b5c]">
            <p>Use ← and → to switch lanes. Collect coins; steer around cones.</p>
            {playing && <p aria-live="polite" className="rounded-full bg-white/80 px-3 py-1">Speed: {speedStage}</p>}
          </div>

          <div className="relative mx-auto h-[min(68vh,680px)] min-h-[410px] w-full max-w-[680px] touch-pan-y overflow-hidden rounded-[30px] border-[7px] border-[#88bd69] bg-[#bfe9f3] shadow-[0_18px_40px_rgba(47,73,54,0.2)] sm:rounded-[36px] sm:border-[9px]" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX }} onTouchEnd={handleTouchEnd}>
            <DrivingScene
              carName={selectedCarOption.name}
              bodyColor={selectedCarOption.body}
              trimColor={selectedCarOption.stroke}
              glassColor={selectedWindowOption?.color ?? selectedCarOption.glass}
              wheelStyle={customizations.wheels ?? 'classic'}
              sticker={customizations.sticker ?? 'none'}
              accessory={customizations.accessory ?? 'none'}
              lane={lane}
              items={items}
              bumping={bumping}
              progressSpeed={progressSpeed}
              className="absolute inset-0"
            />
            {!playing && lives === 0 && (
              <div className="absolute inset-0 z-30 grid place-items-center bg-[#23483c]/35 p-5 backdrop-blur-[2px]">
                <div className="w-full max-w-xs rounded-[28px] border-4 border-white/80 bg-[#fffdf1] px-6 py-7 text-center shadow-xl">
                  <span aria-hidden="true" className="text-5xl">🌟</span>
                  <h2 className="mt-3 font-serif text-2xl font-extrabold text-[#26473b]">Lovely driving!</h2>
                  <p className="mt-2 text-sm leading-6 text-[#526b5c]">{savingRound ? 'Saving your coins...' : roundError || (roundEarned !== null ? `You earned ${roundEarned} coins! Your garage has ${wallet} saved coins.` : 'Your round is finished.')}</p>
                  {roundError && <button type="button" onClick={() => void retrySaveRound()} disabled={savingRound} className="mt-4 min-h-10 w-full rounded-full border-2 border-[#bd6849] px-5 py-2 text-sm font-bold text-[#873b2d] disabled:opacity-60">Try saving again</button>}
                  {roundEarned !== null && <button type="button" onClick={() => setView('garage')} className="mt-5 min-h-12 w-full rounded-full bg-[#f2bd3c] px-6 py-3 font-extrabold text-[#503b12] shadow-[0_4px_0_#cf9222]">Back to Garage</button>}
                </div>
              </div>
            )}
          </div>
          <p className="mx-auto mt-3 max-w-[500px] text-center text-xs font-medium text-[#718078]">Three lanes · endless coins · just for fun</p>
        </>
      )}
    </section>
  )
}
