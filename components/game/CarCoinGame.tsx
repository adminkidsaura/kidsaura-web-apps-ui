'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { finishCarGameRound, purchaseCarGameCar, saveCarGameCustomization, startCarGameRound } from '@/app/play/actions'

type RoadItem = {
  id: number
  lane: number
  y: number
  kind: 'coin' | 'cone'
  state: 'moving' | 'collected' | 'hit'
  effectAt: number
}

const ROAD_LANES = [16.67, 50, 83.33]
const CAR_Y = 77
const CARS = [
  { id: 'starter', name: 'Cherry', price: 0, body: '#f06469', stroke: '#b93248', glass: '#a9e3eb' },
  { id: 'bluebird', name: 'Bluebird', price: 25, body: '#4d9ed1', stroke: '#286b9c', glass: '#c4f1ed' },
  { id: 'sunshine', name: 'Sunshine', price: 60, body: '#f5bc3d', stroke: '#c8881d', glass: '#b9eced' },
  { id: 'plum', name: 'Plum', price: 120, body: '#a878c6', stroke: '#704493', glass: '#c5e8f1' },
] as const
type CarId = typeof CARS[number]['id']
type SpeedStage = 'Slow' | 'Medium' | 'Fast'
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

function LittleCar({ bumping, carId, preview = false, large = false, customizations }: { bumping: boolean; carId: string; preview?: boolean; large?: boolean; customizations?: Record<string, string> }) {
  const car = CARS.find((option) => option.id === carId) ?? CARS[0]
  const wheelStyle = customizations?.wheels ?? 'classic'
  const windowStyle = CUSTOM_OPTIONS.windows.find((option) => option.id === customizations?.windows)
  const sticker = CUSTOM_OPTIONS.sticker.find((option) => option.id === customizations?.sticker)
  const accessory = CUSTOM_OPTIONS.accessory.find((option) => option.id === customizations?.accessory)
  const wheelColor = wheelStyle === 'flower' ? '#e879aa' : wheelStyle === 'rainbow' ? '#8a62c2' : '#303d49'
  const wheelAccent = wheelStyle === 'sparkle' ? '✦' : wheelStyle === 'flower' ? '✿' : wheelStyle === 'rainbow' ? '🌈' : ''
  return (
    <svg viewBox="0 0 84 120" role={preview ? undefined : 'img'} aria-label={preview ? undefined : `Your ${car.name} car`} aria-hidden={preview} className={`${preview ? large ? 'h-64 w-48' : 'h-12 w-9' : 'h-24 w-[68px] sm:h-28 sm:w-[78px]'} drop-shadow-[0_8px_5px_rgba(27,38,42,0.28)] ${!preview ? bumping ? 'car-bump' : 'car-drive-bob' : ''}`}>
      <ellipse cx="42" cy="61" rx="33" ry="53" fill={car.stroke} />
      <path d="M14 34c2-13 9-21 17-23h22c8 2 15 10 17 23l4 55c0 11-7 20-16 21H26c-9-1-16-10-16-21z" fill={car.body} stroke={car.stroke} strokeWidth="3" />
      <path d="M23 27c2-7 7-11 13-12h12c6 1 11 5 13 12l3 18H20z" fill={windowStyle?.color ?? car.glass} stroke="#fff1c8" strokeWidth="3" />
      <path d="M20 49h44v30H20z" rx="8" fill="#fff0c2" stroke={car.stroke} strokeWidth="3" />
      <path d="M24 53h36v22H24z" rx="7" fill={windowStyle?.color ?? car.glass} />
      <path d="M28 56c5-4 9-5 14-5v21c-6 0-10-1-14-4z" fill="#d9f5ee" opacity=".8" />
      <rect x="5" y="38" width="8" height="22" rx="4" fill={wheelColor} />
      <rect x="71" y="38" width="8" height="22" rx="4" fill={wheelColor} />
      <rect x="5" y="77" width="8" height="22" rx="4" fill={wheelColor} />
      <rect x="71" y="77" width="8" height="22" rx="4" fill={wheelColor} />
      {wheelAccent && <text x="3" y="54" fontSize="8" fill="#fff2bd">{wheelAccent}</text>}
      {wheelAccent && <text x="68" y="54" fontSize="8" fill="#fff2bd">{wheelAccent}</text>}
      <path d="M15 22l8-10h8l-5 13zM69 22l-8-10h-8l5 13z" fill="#ffe58a" />
      {sticker && sticker.id !== 'none' && <text x="42" y="91" textAnchor="middle" fontSize="12">{sticker.icon}</text>}
      {accessory?.id === 'bow' && <text x="42" y="15" textAnchor="middle" fontSize="13">🎀</text>}
      {accessory?.id === 'flag' && <path d="M42 8v14m0-14 12 4-12 4" fill="#f06469" stroke="#704493" strokeWidth="2" />}
      {accessory?.id === 'antenna' && <path d="M42 12v10m-5-7q5-5 10 0m-13-3q8-8 16 0" fill="none" stroke="#704493" strokeLinecap="round" strokeWidth="2" />}
      <circle cx="33" cy="64" r="3" fill="#304251" />
      <circle cx="51" cy="64" r="3" fill="#304251" />
      <path d="M36 70q6 6 12 0" fill="none" stroke="#304251" strokeLinecap="round" strokeWidth="2.5" />
      <path d="M33 87h18" stroke="#fff2bd" strokeLinecap="round" strokeWidth="4" />
    </svg>
  )
}

function GoldCoin() {
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" className="h-11 w-11 drop-shadow-[0_4px_2px_rgba(96,65,11,0.3)] sm:h-12 sm:w-12">
      <circle cx="28" cy="28" r="24" fill="#f5a623" stroke="#c87817" strokeWidth="3" />
      <circle cx="28" cy="28" r="18" fill="#ffd95c" stroke="#fff0a5" strokeWidth="3" />
      <path d="M18 28h20M28 18v20" stroke="#e49a1d" strokeLinecap="round" strokeWidth="4" />
      <circle cx="20" cy="18" r="3" fill="#fff8cf" />
    </svg>
  )
}

function TrafficCone() {
  return (
    <svg viewBox="0 0 64 68" role="img" aria-label="Traffic cone" className="h-12 w-12 drop-shadow-[0_4px_2px_rgba(66,48,30,0.28)] sm:h-14 sm:w-14">
      <ellipse cx="32" cy="59" rx="25" ry="6" fill="#39444a" opacity=".35" />
      <path d="M26 10c2-6 10-6 12 0l17 43H9z" fill="#f07837" stroke="#b94c2e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M19 36h27l5 12H14z" fill="#fff1cf" />
      <path d="M8 52h48a4 4 0 0 1 4 4v3H4v-3a4 4 0 0 1 4-4" fill="#f5a044" stroke="#b94c2e" strokeWidth="3" />
      <circle cx="32" cy="18" r="3" fill="#ffe8a3" />
    </svg>
  )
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
  const itemSpeed = useRef(16)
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
      const stage: SpeedStage = elapsed < 15 ? 'Slow' : elapsed < 30 ? 'Medium' : 'Fast'
      itemSpeed.current = stage === 'Slow' ? 10 : stage === 'Medium' ? 27 : 48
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
          const firstContact = y >= CAR_Y - 10 && y <= CAR_Y + 10 && item.lane === laneRef.current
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
      itemSpeed.current = 10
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

          <div className="relative mt-5 grid min-h-[225px] place-items-center overflow-hidden rounded-[30px] border-4 border-[#f1d991] bg-[linear-gradient(180deg,#c8eff2_0%,#f8f2d5_62%,#8bcf79_62%,#77ba68_100%)] sm:min-h-[270px]">
            <span aria-hidden="true" className="absolute left-6 top-5 text-3xl">☁️</span>
            <span aria-hidden="true" className="absolute right-8 top-8 text-3xl">☀️</span>
            <span aria-hidden="true" className="absolute bottom-3 left-[12%] text-2xl">🌼</span>
            <span aria-hidden="true" className="absolute bottom-3 right-[12%] text-2xl">🌷</span>
            <div className="garage-display-platform absolute bottom-5 h-5 w-56 rounded-[50%] bg-[#57796c]/25" />
            <div className="relative z-10 -translate-y-3">
              <LittleCar bumping={false} carId={selectedCar} large customizations={customizations} />
            </div>
          </div>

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

          <div className="relative mx-auto h-[min(68vh,680px)] min-h-[410px] w-full max-w-[500px] touch-pan-y overflow-hidden rounded-[30px] border-[7px] border-[#88bd69] bg-[#a8d985] shadow-[0_18px_40px_rgba(47,73,54,0.2)] sm:rounded-[36px] sm:border-[9px]" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX }} onTouchEnd={handleTouchEnd}>
            <div className="absolute inset-0 bg-[linear-gradient(90deg,#aad986_0%,#8bcf79_13%,#8bcf79_87%,#aad986_100%)]" />
            <div className="absolute left-[3%] top-[12%] text-3xl opacity-80" aria-hidden="true">🌼</div>
            <div className="absolute right-[4%] top-[30%] text-3xl opacity-80" aria-hidden="true">🌳</div>
            <div className="absolute left-[4%] top-[55%] text-3xl opacity-80" aria-hidden="true">🌷</div>
            <div className="absolute right-[3%] top-[73%] text-3xl opacity-80" aria-hidden="true">🌻</div>
            <div className="absolute left-[14%] top-0 h-full w-[72%] overflow-hidden border-x-[7px] border-[#f3d982] bg-[#59646d] sm:border-x-[9px]">
              <div aria-hidden="true" className="coin-road-divider absolute inset-y-0 left-1/3 w-[5px]" style={{ animationDuration: speedStage === 'Slow' ? '1.2s' : speedStage === 'Medium' ? '0.5s' : '0.24s' }} />
              <div aria-hidden="true" className="coin-road-divider absolute inset-y-0 left-2/3 w-[5px]" style={{ animationDuration: speedStage === 'Slow' ? '1.2s' : speedStage === 'Medium' ? '0.5s' : '0.24s' }} />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.035)_50%,transparent_100%)]" />
              {items.map((item) => (
                <div key={item.id} className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-[opacity,transform] duration-300 ${item.state !== 'moving' ? 'scale-150 opacity-0' : ''}`} style={{ left: `${ROAD_LANES[item.lane]}%`, top: `${item.y}%` }}>
                  {item.kind === 'coin' ? <GoldCoin /> : <TrafficCone />}
                </div>
              ))}
              <div className="absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-200 ease-out" style={{ left: `${ROAD_LANES[lane]}%`, top: `${CAR_Y}%` }} aria-label={`Car in ${['left', 'middle', 'right'][lane]} lane`}>
                <LittleCar bumping={bumping} carId={selectedCar} customizations={customizations} />
              </div>
            </div>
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
