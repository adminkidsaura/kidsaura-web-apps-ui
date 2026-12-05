import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { logout } from '@/app/(auth)/actions'
import CarCoinGame from '@/components/game/CarCoinGame'

export default async function PlayPage({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const { child: childParam } = await searchParams
  const { supabase, userId } = await requireUser()
  const { data: children } = await supabase
    .from('child_profiles')
    .select('id, display_name')
    .eq('parent_id', userId)
    .order('created_at')
  const selectedChild = children?.find((profile) => profile.id === childParam)
    ?? (children?.length === 1 ? children[0] : undefined)
  const { data: gameData } = selectedChild
    ? await supabase.rpc('get_car_game_data', { p_child: selectedChild.id })
    : { data: null }
  const rawGame = gameData as Partial<{
    balance: number
    selected_car: string
    unlocked_cars: string[]
    selected_customizations: Record<string, string>
    unlocked_options: { category: string; option_id: string }[]
  }> | null
  const savedGame = selectedChild ? {
    balance: typeof rawGame?.balance === 'number' ? rawGame.balance : 0,
    selected_car: rawGame?.selected_car ?? 'starter',
    unlocked_cars: Array.isArray(rawGame?.unlocked_cars) ? rawGame.unlocked_cars : ['starter'],
    selected_customizations: rawGame?.selected_customizations ?? { wheels: 'classic', windows: 'sky', sticker: 'none', accessory: 'none' },
    unlocked_options: Array.isArray(rawGame?.unlocked_options)
      ? rawGame.unlocked_options.filter((option): option is { category: string; option_id: string } => (
        !!option && typeof option.category === 'string' && typeof option.option_id === 'string'
      ))
      : [
        { category: 'wheels', option_id: 'classic' },
        { category: 'windows', option_id: 'sky' },
        { category: 'sticker', option_id: 'none' },
        { category: 'accessory', option_id: 'none' },
      ],
  } : null
  const learnerQuery = selectedChild ? `?child=${selectedChild.id}` : ''

  return (
    <main className="min-h-screen bg-[#f4f7f1] text-[#21372e]">
      <header className="border-b border-[#dce4da] bg-[#fffefa]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="KidsAura home">
            <span className="grid size-10 place-items-center rounded-full bg-[#f7c95c] font-serif text-xl font-bold text-[#233c32]">K</span>
            <span className="font-serif text-xl font-bold">KidsAura</span>
          </Link>
          <nav aria-label="Parent navigation" className="order-3 flex w-full items-center gap-6 overflow-x-auto text-sm sm:order-none sm:w-auto">
            <Link href={`/parent/dashboard${learnerQuery}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Overview</Link>
            <Link href="/parent/children" className="py-2 text-[#607168] transition hover:text-[#21372e]">Children</Link>
            <Link href={`/learn${learnerQuery}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Learn</Link>
            <Link href={`/points${learnerQuery}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Points</Link>
            <span aria-current="page" className="border-b-2 border-[#bd6849] py-2 font-bold text-[#21372e]">Play</span>
            <Link href="/parent/settings" className="py-2 text-[#607168] transition hover:text-[#21372e]">Settings</Link>
          </nav>
          <form action={logout}>
            <button className="rounded-md border border-[#cbd6cc] px-4 py-2 text-sm font-semibold text-[#40564a] transition hover:border-[#809688] hover:bg-[#f4f7f1] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20">
              Log out
            </button>
          </form>
        </div>
      </header>

      {selectedChild && savedGame ? (
        <CarCoinGame
          key={selectedChild.id}
          childId={selectedChild.id}
          playerName={selectedChild.display_name}
          initialBalance={savedGame.balance}
          initialSelectedCar={savedGame.selected_car}
          initialUnlockedCars={savedGame.unlocked_cars}
          initialCustomizations={savedGame.selected_customizations}
          initialUnlockedOptions={savedGame.unlocked_options}
        />
      ) : children && children.length > 1 ? (
        <section className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Pick a driver</p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-[#26473b]">Who is driving today?</h1>
          <ul className="mt-7 divide-y divide-[#dce4da] border-y border-[#cfd9cf]">
            {children.map((profile) => (
              <li key={profile.id}>
                <Link href={`/play?child=${profile.id}`} className="flex min-h-20 items-center justify-between gap-4 py-4 font-semibold text-[#30483b] hover:bg-white/70">
                  <span>{profile.display_name}</span><span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Pick a driver</p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-[#26473b]">Add a driver first</h1>
          <p className="mt-3 leading-7 text-[#607168]">Create a child profile to save their coins and garage.</p>
          <Link href="/parent/children" className="mt-6 inline-flex rounded-full bg-[#23483c] px-6 py-3 font-bold text-white">Add child profile</Link>
        </section>
      )}
    </main>
  )
}
