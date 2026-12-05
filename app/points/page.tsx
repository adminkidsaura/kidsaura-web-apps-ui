import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { logout } from '@/app/(auth)/actions'
import { awardAuraPoints, redeemAuraPoints } from './actions'

export const instant = false

export default async function PointsPage({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const { child: childId } = await searchParams
  const { supabase, userId } = await requireUser()
  const { data: children } = await supabase
    .from('child_profiles')
    .select('id, display_name')
    .eq('parent_id', userId)
    .order('created_at')
  const selectedChild = children?.find((profile) => profile.id === childId)
    ?? (children?.length === 1 ? children[0] : undefined)
  const learnerQuery = selectedChild ? `?child=${selectedChild.id}` : ''

  const childIds = selectedChild ? [selectedChild.id] : []
  const withReason = childIds.length
    ? await supabase
      .from('star_transactions')
      .select('child_id, amount, reason, created_at')
      .in('child_id', childIds)
      .order('created_at', { ascending: false })
    : { data: [], error: null }
  let transactions: { child_id: string; amount: number; reason: string | null; created_at: string }[] | null = withReason.data
  let pointsSetupNotice = false
  let pointsLoadError = false
  if (withReason.error && childIds.length) {
    // Keep existing balances visible before the reason-column migration lands.
    const fallback = await supabase
      .from('star_transactions')
      .select('child_id, amount, created_at')
      .in('child_id', childIds)
      .order('created_at', { ascending: false })
    if (fallback.error) {
      transactions = null
      pointsLoadError = true
    } else {
      transactions = (fallback.data ?? []).map((transaction) => ({ ...transaction, reason: null }))
      pointsSetupNotice = true
    }
  }
  const balances = (selectedChild ? [selectedChild] : []).map((child) => ({
    ...child,
    points: (transactions ?? []).reduce((total, transaction) => total + (transaction.child_id === child.id ? transaction.amount : 0), 0),
    recent: (transactions ?? []).filter((transaction) => transaction.child_id === child.id).slice(0, 5),
  }))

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
            <span aria-current="page" className="border-b-2 border-[#bd6849] py-2 font-bold text-[#21372e]">Points</span>
            <Link href={`/play${learnerQuery}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Play</Link>
            <Link href="/parent/settings" className="py-2 text-[#607168] transition hover:text-[#21372e]">Settings</Link>
          </nav>
          <form action={logout}>
            <button className="rounded-md border border-[#cbd6cc] px-4 py-2 text-sm font-semibold text-[#40564a] transition hover:border-[#809688] hover:bg-[#f4f7f1] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20">Log out</button>
          </form>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-9 sm:px-8 sm:pt-12">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Celebrate positive choices</p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">Aura Points</h1>
        <p className="mt-3 max-w-2xl leading-7 text-[#607168]">Recognise effort, responsibility, helpfulness, and good choices. Children collect Aura Points over time and can work toward rewards with them.</p>
        {selectedChild && children && children.length > 1 && <Link href="/points" className="mt-3 inline-block text-sm font-semibold text-[#426b56] underline underline-offset-4">Change learner</Link>}
        {pointsSetupNotice && <p role="status" className="mt-5 rounded-xl border border-[#ead58a] bg-[#fff9da] p-4 text-sm text-[#654a13]">Showing saved points, but the Aura Points updates are not fully installed yet. Apply the pending Supabase migrations to enable daily activity and streak points.</p>}
        {pointsLoadError && <p role="alert" className="mt-5 rounded-xl border border-[#e7c2b9] bg-[#fff1ed] p-4 text-sm text-[#873b2d]">Could not load points right now. Check the Supabase connection and migration status.</p>}
        {!selectedChild && children && children.length > 1 ? (
          <section className="mt-8 max-w-3xl">
            <h2 className="font-serif text-2xl font-bold text-[#30483b]">Who is collecting points?</h2>
            <ul className="mt-4 divide-y divide-[#dce4da] border-y border-[#cfd9cf]">
              {children.map((profile) => (
                <li key={profile.id}>
                  <Link href={`/points?child=${profile.id}`} className="flex min-h-20 items-center justify-between gap-4 py-4 font-semibold text-[#30483b] transition hover:bg-white/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#527c63]/20">
                    <span>{profile.display_name}</span><span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : balances.length ? (
          <ul className="mt-8 grid gap-5">
            {balances.map((child) => (
              <li key={child.id} className="rounded-3xl border border-[#dce4da] bg-[#fffefa] p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-serif text-2xl font-bold text-[#30483b]">{child.display_name}</h2>
                  <span className="rounded-2xl border-2 border-[#f1c84b] bg-[#fff9da] px-5 py-2 text-lg font-extrabold text-[#654a13]">✨ {child.points} Aura Points</span>
                </div>
                <form action={awardAuraPoints} className="mt-6 grid gap-4 border-t border-[#dce4da] pt-5 sm:grid-cols-[1fr_130px_auto] sm:items-end">
                  <input type="hidden" name="child_id" value={child.id} />
                  <label className="grid gap-2 text-sm font-semibold text-[#40564a]">
                    Celebrate what they did
                    <input name="reason" required minLength={3} maxLength={120} placeholder="Helped tidy up, showed kindness…" className="h-12 rounded-xl border border-[#cbd6cc] bg-white px-4 font-normal outline-none focus:border-[#78a96c] focus:ring-4 focus:ring-[#527c63]/15" />
                  </label>
                  <label className="grid gap-2 text-sm font-semibold text-[#40564a]">
                    Points
                    <input name="amount" type="number" min="1" max="100" defaultValue="5" required className="h-12 rounded-xl border border-[#cbd6cc] bg-white px-4 outline-none focus:border-[#78a96c] focus:ring-4 focus:ring-[#527c63]/15" />
                  </label>
                  <button className="min-h-12 rounded-full bg-[#23483c] px-5 py-3 font-bold text-white transition hover:bg-[#315e4f]">Award points</button>
                </form>
                <h3 className="mt-6 font-bold text-[#30483b]">Recent progress</h3>
                {child.recent.length ? (
                  <ul className="mt-2 divide-y divide-[#e5ebe3]">
                    {child.recent.map((transaction) => (
                      <li key={`${transaction.created_at}-${transaction.amount}`} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                        <span className="text-[#607168]">{transaction.reason ?? 'Learning points'} <time className="ml-1 text-xs text-[#87938c]">{new Date(transaction.created_at).toLocaleDateString()}</time></span>
                        <span className={`font-bold ${transaction.amount > 0 ? 'text-[#426b56]' : 'text-[#995947]'}`}>{transaction.amount > 0 ? '+' : ''}{transaction.amount}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-sm text-[#607168]">Daily activity points and streak bonuses will appear here.</p>}
                <details className="mt-5 border-t border-[#dce4da] pt-4">
                  <summary className="cursor-pointer font-semibold text-[#426b56]">Record a reward</summary>
                  <form action={redeemAuraPoints} className="mt-4 grid gap-4 sm:grid-cols-[1fr_130px_auto] sm:items-end">
                    <input type="hidden" name="child_id" value={child.id} />
                    <label className="grid gap-2 text-sm font-semibold text-[#40564a]">
                      Reward
                      <input name="reward" required minLength={2} maxLength={120} placeholder="Choose a family activity…" className="h-12 rounded-xl border border-[#cbd6cc] bg-white px-4 font-normal outline-none focus:border-[#78a96c] focus:ring-4 focus:ring-[#527c63]/15" />
                    </label>
                    <label className="grid gap-2 text-sm font-semibold text-[#40564a]">
                      Points to use
                      <input name="amount" type="number" min="1" max={child.points} required className="h-12 rounded-xl border border-[#cbd6cc] bg-white px-4 outline-none focus:border-[#78a96c] focus:ring-4 focus:ring-[#527c63]/15" />
                    </label>
                    <button className="min-h-12 rounded-full border-2 border-[#b8c5bb] px-5 py-3 font-bold text-[#30483b] transition hover:bg-[#f4f7f1]">Use points</button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-8 rounded-2xl border border-[#dce4da] bg-white p-6">
            <p className="font-semibold">Add a child profile to start collecting points.</p>
            <Link href="/parent/children" className="mt-4 inline-flex rounded-full bg-[#23483c] px-5 py-3 font-bold text-white">Add child profile</Link>
          </div>
        )}
      </section>
    </main>
  )
}
