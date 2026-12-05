import Link from 'next/link'
import { connection } from 'next/server'
import { requireUser } from '@/lib/auth'
import { addChild, deleteChild } from './actions'
import { logout } from '@/app/(auth)/actions'
import { grades } from '@/lib/validation'

export default async function Children({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  await connection()
  const { supabase, userId } = await requireUser()
  const { limit } = await searchParams
  const { data: children } = await supabase
    .from('child_profiles').select('id, display_name, grade').eq('parent_id', userId).order('created_at')
  const profileLimitReached = process.env.NODE_ENV === 'production' && Boolean(children?.length)
  return (
    <main className="min-h-screen bg-[#f4f7f1] text-[#21372e]">
      <header className="border-b border-[#dce4da] bg-[#fffefa]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="KidsAura home">
            <span className="grid size-10 place-items-center rounded-full bg-[#f7c95c] font-serif text-xl font-bold text-[#233c32]">K</span>
            <span className="font-serif text-xl font-bold">KidsAura</span>
          </Link>
          <nav aria-label="Parent navigation" className="order-3 flex w-full items-center gap-6 overflow-x-auto text-sm sm:order-none sm:w-auto">
            <Link href="/parent/dashboard" className="py-2 text-[#607168] transition hover:text-[#21372e]">Overview</Link>
            <span aria-current="page" className="border-b-2 border-[#bd6849] py-2 font-bold text-[#21372e]">Children</span>
            <Link href="/learn" className="py-2 text-[#607168] transition hover:text-[#21372e]">Learn</Link>
            <Link href="/points" className="py-2 text-[#607168] transition hover:text-[#21372e]">Points</Link>
            <Link href="/play" className="py-2 text-[#607168] transition hover:text-[#21372e]">Play</Link>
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
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Parent space</p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">Your children</h1>
          <p className="mt-3 leading-7 text-[#607168]">Manage profiles for the young learners in your family.</p>
        </div>

        {limit === '1' && (
          <p role="status" className="mt-6 max-w-2xl border-l-4 border-[#bd6849] bg-[#fffefa] px-4 py-3 text-sm leading-6 text-[#52645c]">
            The free trial includes one child profile. Upgrade to Premium to add more children.
          </p>
        )}

        <div className="mt-9 grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)] lg:gap-16">
          <section aria-labelledby="profiles-heading">
            <div className="flex items-baseline justify-between gap-3 border-b border-[#cfd9cf] pb-4">
              <h2 id="profiles-heading" className="font-serif text-2xl font-bold">Profiles</h2>
              <span className="text-sm text-[#607168]">{children?.length ?? 0} {(children?.length ?? 0) === 1 ? 'child' : 'children'}</span>
            </div>
            {children?.length ? (
              <ul className="divide-y divide-[#dce4da]">
                {children.map((child) => (
                  <li key={child.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                    <div className="flex min-w-0 items-center gap-4">
                      <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-[#e6eee5] font-serif text-lg font-bold text-[#426b56]">
                        {child.display_name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#263d32]">{child.display_name}</p>
                        <p className="mt-1 text-sm text-[#607168]">Grade {child.grade}</p>
                      </div>
                    </div>
                    <form action={deleteChild}>
                      <input type="hidden" name="id" value={child.id} />
                      <details className="relative">
                        <summary className="cursor-pointer list-none rounded-md px-3 py-2 text-sm font-semibold text-[#8b4937] transition hover:bg-[#fff0e8] focus:outline-none focus:ring-4 focus:ring-[#bd6849]/20">
                          Remove
                        </summary>
                        <div className="absolute right-0 z-10 mt-2 w-56 rounded-md border border-[#e4c9bd] bg-[#fffefa] p-3 shadow-lg">
                          <p className="text-sm leading-5 text-[#596b62]">This also removes this child’s profiles and results.</p>
                          <button className="mt-3 w-full rounded-md bg-[#a94937] px-3 py-2 text-sm font-bold text-white transition hover:bg-[#873b2d]">
                            Delete profile
                          </button>
                        </div>
                      </details>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="border-b border-[#dce4da] py-10">
                <p className="font-serif text-xl font-bold">No profiles yet</p>
                <p className="mt-2 text-sm leading-6 text-[#607168]">Add a child profile to start choosing activities for them.</p>
              </div>
            )}
          </section>

          <section aria-labelledby="add-child-heading" className="h-fit border-t border-[#cfd9cf] pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            {profileLimitReached ? (
              <>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Free trial limit reached</p>
                <h2 id="add-child-heading" className="mt-2 font-serif text-2xl font-bold">Need another profile?</h2>
                <p className="mt-2 text-sm leading-6 text-[#607168]">Your free trial includes one child. Premium will let you add profiles for your whole family.</p>
                <Link href="/premium" className="mt-6 inline-flex min-h-12 items-center justify-center rounded-md bg-[#23483c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315e4f] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25">
                  Explore Premium
                </Link>
              </>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Family profiles</p>
                <h2 id="add-child-heading" className="mt-2 font-serif text-2xl font-bold">Add a child</h2>
                <p className="mt-2 text-sm leading-6 text-[#607168]">Use a first name or nickname only.</p>
                <form action={addChild} className="mt-6 grid gap-5">
                  <label className="grid gap-2 text-sm font-semibold text-[#30463c]">
                    Display name
                    <input
                      name="display_name"
                      maxLength={30}
                      autoComplete="off"
                      required
                      className="h-12 w-full rounded-lg border border-[#c8d0c8] bg-[#fffefa] px-4 text-base font-normal text-[#20372e] outline-none transition placeholder:text-[#89968e] focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15"
                      placeholder="What should we call them?"
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-semibold text-[#30463c]">
                    Grade
                    <select name="grade" className="h-12 w-full rounded-lg border border-[#c8d0c8] bg-[#fffefa] px-4 text-base font-normal text-[#20372e] outline-none transition focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15">
                      {grades.map((grade) => <option key={grade}>{grade}</option>)}
                    </select>
                  </label>
                  <button className="h-12 rounded-md bg-[#23483c] px-5 text-sm font-bold text-white transition hover:bg-[#315e4f] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25">
                    Add child profile
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
