import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { logout } from '@/app/(auth)/actions'

const subjects = [
  { name: 'Maths', description: 'Build number sense and practise problem-solving.', href: '/learn/maths', status: 'Available', tone: 'bg-[#e6eee5] text-[#426b56]' },
  { name: 'English', description: 'Reading, spelling, and language activities.', href: null, status: 'Coming soon', tone: 'bg-[#f7ead8] text-[#8a5836]' },
  { name: 'Gaeilge', description: 'Explore Irish words and everyday phrases.', href: null, status: 'Coming soon', tone: 'bg-[#e2edf0] text-[#426875]' },
  { name: 'General knowledge', description: 'Discover the world through curious questions.', href: null, status: 'Coming soon', tone: 'bg-[#f6e5e0] text-[#995947]' },
]

export default async function LearnPage({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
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
            <span aria-current="page" className="border-b-2 border-[#bd6849] py-2 font-bold text-[#21372e]">Learn</span>
            <Link href={`/points${learnerQuery}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Points</Link>
            <Link href={`/play${learnerQuery}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Play</Link>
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
        {selectedChild ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Learning as {selectedChild.display_name}</p>
                <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">Choose a subject</h1>
                <p className="mt-3 leading-7 text-[#607168]">Short activities help children practise new skills and grow their confidence, one step at a time.</p>
              </div>
              <Link href="/learn" className="text-sm font-semibold text-[#426b56] underline underline-offset-4">Change learner</Link>
            </div>

            <ul className="mt-9 grid gap-x-10 sm:grid-cols-2">
              {subjects.map((subject) => (
                <li key={subject.name} className="border-t border-[#cfd9cf] py-5">
                  {subject.href ? (
                    <Link href={`${subject.href}?child=${selectedChild.id}`} className="group flex min-h-32 items-start justify-between gap-5 rounded-sm focus:outline-none focus-visible:ring-4 focus-visible:ring-[#527c63]/20">
                      <span>
                        <span className="font-serif text-2xl font-bold text-[#263d32] transition group-hover:text-[#426b56]">{subject.name}</span>
                        <span className="mt-2 block max-w-sm leading-6 text-[#607168]">{subject.description}</span>
                      </span>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${subject.tone}`}>{subject.status}</span>
                    </Link>
                  ) : (
                    <div className="flex min-h-32 items-start justify-between gap-5">
                      <span>
                        <span className="font-serif text-2xl font-bold text-[#263d32]">{subject.name}</span>
                        <span className="mt-2 block max-w-sm leading-6 text-[#607168]">{subject.description}</span>
                      </span>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${subject.tone}`}>{subject.status}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : children?.length ? (
          <section className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Choose a learner</p>
            <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">Who is learning today?</h1>
            <p className="mt-3 leading-7 text-[#607168]">Choose a child to see their learning activities.</p>
            <ul className="mt-7 divide-y divide-[#dce4da] border-y border-[#cfd9cf]">
              {children.map((profile) => (
                <li key={profile.id}>
                  <Link href={`/learn?child=${profile.id}`} className="flex min-h-20 items-center justify-between gap-4 py-4 font-semibold text-[#30483b] transition hover:bg-white/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#527c63]/20">
                    <span>{profile.display_name}</span><span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="max-w-2xl border-y border-[#cfd9cf] py-10">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Choose a learner</p>
            <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e]">Add a learner first</h1>
            <p className="mt-3 leading-7 text-[#607168]">Create a child profile first, then return to choose their learning activities.</p>
            <Link href="/parent/children" className="mt-5 inline-flex rounded-md bg-[#23483c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315e4f]">Add a child profile</Link>
          </section>
        )}
      </div>
    </main>
  )
}
