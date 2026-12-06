import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { logout } from '@/app/(auth)/actions'

const formulaCards = [
  {
    shape: 'Triangle',
    area: '½ × base × perpendicular height',
    perimeter: 'side a + side b + side c',
    note: 'Use the perpendicular height for the area.',
    symbol: '△',
  },
  {
    shape: 'Square',
    area: 'side × side  (side²)',
    perimeter: '4 × side',
    note: 'All four sides have the same length.',
    symbol: '□',
  },
  {
    shape: 'Rectangle',
    area: 'length × width',
    perimeter: '2 × (length + width)',
    note: 'Opposite sides have the same length.',
    symbol: '▭',
  },
  {
    shape: 'Circle',
    area: 'π × radius²',
    perimeter: '2 × π × radius  (or π × diameter)',
    note: 'The perimeter of a circle is also called its circumference.',
    symbol: '○',
  },
] as const

export default async function MathsFormulas({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const { child } = await searchParams
  const { supabase, userId } = await requireUser()
  const { data: children } = await supabase
    .from('child_profiles')
    .select('id, display_name, grade')
    .eq('parent_id', userId)
    .order('created_at')

  const eligibleChildren = (children ?? []).filter((profile) => (
    ['4th Class', '5th Class', '6th Class'].includes(profile.grade)
  ))
  const selectedChild = eligibleChildren.find((profile) => profile.id === child)
    ?? (eligibleChildren.length === 1 ? eligibleChildren[0] : undefined)

  if (child && !eligibleChildren.some((profile) => profile.id === child)) {
    redirect('/learn/maths')
  }

  return (
    <main className="min-h-screen bg-[#f4f7f1] text-[#21372e]">
      <header className="border-b border-[#dce4da] bg-[#fffefa]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="KidsAura home">
            <span className="grid size-10 place-items-center rounded-full bg-[#f7c95c] font-serif text-xl font-bold text-[#233c32]">K</span>
            <span className="font-serif text-xl font-bold">KidsAura</span>
          </Link>
          <nav aria-label="Parent navigation" className="order-3 flex w-full items-center gap-6 overflow-x-auto text-sm sm:order-none sm:w-auto">
            <Link href={`/parent/dashboard${selectedChild ? `?child=${selectedChild.id}` : ''}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Overview</Link>
            <Link href="/parent/children" className="py-2 text-[#607168] transition hover:text-[#21372e]">Children</Link>
            <Link href={`/learn${selectedChild ? `?child=${selectedChild.id}` : ''}`} className="border-b-2 border-[#bd6849] py-2 font-bold text-[#21372e]">Learn</Link>
            <Link href={`/points${selectedChild ? `?child=${selectedChild.id}` : ''}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Points</Link>
            <Link href={`/play${selectedChild ? `?child=${selectedChild.id}` : ''}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Play</Link>
            <Link href="/parent/settings" className="py-2 text-[#607168] transition hover:text-[#21372e]">Settings</Link>
          </nav>
          <form action={logout}>
            <button className="rounded-md border border-[#cbd6cc] px-4 py-2 text-sm font-semibold text-[#40564a] transition hover:border-[#809688] hover:bg-[#f4f7f1] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20">
              Log out
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 pb-16 pt-9 sm:px-8 sm:pt-12">
        <Link href={`/learn/maths${selectedChild ? `?child=${selectedChild.id}` : ''}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#426b56] underline underline-offset-4">
          <span aria-hidden="true">←</span> Back to Maths
        </Link>

        {!selectedChild ? (
          eligibleChildren.length > 1 ? (
            <section className="mt-8 max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Formula reference</p>
              <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e]">Who is learning?</h1>
              <p className="mt-3 leading-7 text-[#607168]">Choose a 4th, 5th, or 6th Class learner.</p>
              <ul className="mt-6 divide-y divide-[#dce4da] border-y border-[#cfd9cf]">
                {eligibleChildren.map((profile) => (
                  <li key={profile.id}>
                    <Link href={`/learn/maths/formulas?child=${profile.id}`} className="flex min-h-20 items-center justify-between gap-4 py-4 font-semibold text-[#30483b] transition hover:bg-white/70">
                      <span>{profile.display_name} <span className="font-normal text-[#607168]">· {profile.grade}</span></span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <section className="mt-8 max-w-2xl border-y border-[#cfd9cf] py-10">
              <h1 className="font-serif text-3xl font-bold">Formulas are for 4th, 5th, and 6th Class</h1>
              <p className="mt-3 leading-7 text-[#607168]">Choose a learner in one of these classes to view the area and perimeter reference.</p>
            </section>
          )
        ) : (
          <>
            <div className="mt-8 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">{selectedChild.grade} · Formula reference</p>
              <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">Area and perimeter formulas</h1>
              <p className="mt-3 leading-7 text-[#607168]">Keep this page nearby while you practise, {selectedChild.display_name}. Area tells how much space is inside a shape. Perimeter is the distance around it.</p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {formulaCards.map((card) => (
                <article key={card.shape} className="rounded-2xl border border-[#cfd9cf] bg-[#fffefa] p-5 sm:p-6">
                  <div className="flex items-center gap-3 border-b border-[#e1e8df] pb-4">
                    <span aria-hidden="true" className="grid size-12 place-items-center rounded-xl bg-[#e6eee5] font-serif text-3xl text-[#426b56]">{card.symbol}</span>
                    <h2 className="font-serif text-2xl font-bold text-[#263d32]">{card.shape}</h2>
                  </div>
                  <dl className="mt-4 space-y-4">
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-[0.12em] text-[#bd6849]">Area</dt>
                      <dd className="mt-1 text-lg font-bold text-[#30483b]">{card.area}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-[0.12em] text-[#bd6849]">Perimeter</dt>
                      <dd className="mt-1 text-lg font-bold text-[#30483b]">{card.perimeter}</dd>
                    </div>
                  </dl>
                  <p className="mt-4 border-t border-[#e1e8df] pt-3 text-sm leading-6 text-[#607168]">{card.note}</p>
                </article>
              ))}
            </div>

            <p className="mt-5 rounded-xl bg-[#e6eee5] px-5 py-4 text-sm leading-6 text-[#40564a]">
              Area is measured in square units, such as cm². Perimeter is measured in units of length, such as cm.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
