import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { logout } from '@/app/(auth)/actions'

export const instant = false

export default async function Home() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const isSignedIn = Boolean(data?.claims)

  return (
    <main className="min-h-screen bg-[#fbf8ef] text-[#1e332d]">
      <section className="relative isolate flex min-h-[620px] flex-col overflow-hidden bg-[#23483c] text-white sm:min-h-[680px]">
        <img
          src="https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=2400&q=85"
          alt=""
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-[#102820]/55" />

        <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" aria-label="KidsAura home" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-[#f7c95c] font-serif text-xl font-bold text-[#233c32]">K</span>
            <span className="font-serif text-2xl font-bold">KidsAura</span>
          </Link>
          {isSignedIn ? (
            <div className="flex items-center gap-3">
              <Link href="/parent/dashboard" className="rounded-full border border-white/60 px-5 py-2.5 text-sm font-semibold transition hover:bg-white hover:text-[#1e332d]">
                Parent dashboard
              </Link>
              <form action={logout}>
                <button className="rounded-full border border-white/60 px-5 py-2.5 text-sm font-semibold transition hover:bg-white hover:text-[#1e332d]">
                  Log out
                </button>
              </form>
            </div>
          ) : (
            <Link href="/login" className="rounded-full border border-white/60 px-5 py-2.5 text-sm font-semibold transition hover:bg-white hover:text-[#1e332d]">
              Parent sign in
            </Link>
          )}
        </header>

        <div className="mx-auto flex w-full max-w-7xl flex-1 items-center px-5 pb-20 pt-16 sm:px-8 sm:pb-24">
          <div className="max-w-2xl">
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.18em] text-[#f7d88e]">Curiosity starts here</p>
            <h1 className="max-w-xl font-serif text-5xl font-bold leading-[1.04] sm:text-7xl">
              A brighter way to learn, one little win at a time.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-white/90">
              A happy place for children to practise, play, and feel proud of what they can do.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/learn" className="rounded-full bg-[#f7c95c] px-7 py-3.5 font-bold text-[#233c32] transition hover:bg-[#ffdc83]">
                Start learning
              </Link>
              {!isSignedIn && (
                <Link href="/signup" className="rounded-full border border-white/60 px-7 py-3.5 font-semibold transition hover:bg-white/10">
                  Create a parent account
                </Link>
              )}
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-3 bg-[#e88d68]" />
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-[1fr_auto] sm:items-center sm:px-8 sm:py-12">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#bd6849]">Made for growing minds</p>
          <h2 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Ready when they are.</h2>
          <p className="mt-2 max-w-xl leading-7 text-[#52645c]">Pick a player, choose an activity, and celebrate every step forward.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/learn" className="rounded-full bg-[#23483c] px-6 py-3 font-semibold text-white transition hover:bg-[#315e4f]">
            Explore learning
          </Link>
          <Link href={isSignedIn ? '/parent/dashboard' : '/login'} className="rounded-full border border-[#b8c5bb] px-6 py-3 font-semibold transition hover:bg-white">
            {isSignedIn ? 'Parent dashboard' : 'Parent sign in'}
          </Link>
        </div>
      </section>
    </main>
  )
}