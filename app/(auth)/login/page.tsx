import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { login } from '../actions'

export default async function Login({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (data?.claims) redirect('/parent/dashboard')

  const { message } = await searchParams
  return (
    <main className="grid min-h-screen bg-[#fbf8ef] text-[#20372e] lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative isolate flex min-h-[230px] flex-col justify-between overflow-hidden bg-[#23483c] px-6 py-5 text-white sm:min-h-[300px] sm:px-10 lg:min-h-screen lg:px-14 lg:py-10">
        <div
          role="img"
          aria-label="A child enjoying a playful moment outside"
          className="absolute inset-0 -z-20 bg-cover bg-center"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1800&q=85')" }}
        />
        <div className="absolute inset-0 -z-10 bg-[#102820]/55" />
        <Link href="/" className="flex w-fit items-center gap-3" aria-label="KidsAura home">
          <span className="grid size-10 place-items-center rounded-full bg-[#f7c95c] font-serif text-xl font-bold text-[#233c32]">K</span>
          <span className="font-serif text-2xl font-bold">KidsAura</span>
        </Link>
        <div className="max-w-lg pb-2 pt-10 lg:pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#f7d88e]">A little progress adds up</p>
          <h2 className="font-serif text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">Their next proud moment starts here.</h2>
          <p className="mt-4 hidden max-w-md text-base leading-7 text-white/90 sm:block">Pick up where your family left off and see what they are ready to discover next.</p>
        </div>
        <span className="absolute bottom-0 left-0 right-0 h-2 bg-[#e88d68]" />
      </section>

      <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-[#52645c] transition hover:text-[#20372e]">
            <span aria-hidden="true">←</span> Back to home
          </Link>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#bd6849]">Parent space</p>
          <h1 className="mt-2 font-serif text-4xl font-bold tracking-normal text-[#20372e] sm:text-5xl">Welcome back</h1>
          <p className="mt-3 leading-7 text-[#596b62]">Sign in to manage your family and cheer on their learning.</p>

          {message && (
            <p role="status" className="mt-6 rounded-lg border border-[#d99a82] bg-[#fff0e8] px-4 py-3 text-sm leading-6 text-[#793f2c]">
              {message}
            </p>
          )}

          <form action={login} className="mt-8 grid gap-5">
            <label className="grid gap-2 text-sm font-semibold text-[#30463c]">
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                className="h-12 w-full rounded-lg border border-[#c8d0c8] bg-white px-4 text-base font-normal text-[#20372e] outline-none transition placeholder:text-[#89968e] focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15"
                placeholder="you@example.com"
              />
            </label>
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="password" className="text-sm font-semibold text-[#30463c]">Password</label>
                <Link href="/forgot-password" className="text-sm font-semibold text-[#426b56] underline decoration-[#9eb2a2] underline-offset-4 transition hover:text-[#20372e]">
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="h-12 w-full rounded-lg border border-[#c8d0c8] bg-white px-4 text-base text-[#20372e] outline-none transition focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15"
              />
            </div>
            <button className="mt-2 h-12 rounded-lg bg-[#23483c] px-5 font-bold text-white transition hover:bg-[#315e4f] focus:outline-none focus:ring-4 focus:ring-[#527c63]/30">
              Sign in
            </button>
          </form>

          <p className="mt-8 border-t border-[#dce1d8] pt-6 text-center text-sm text-[#596b62]">
            New to KidsAura?{' '}
            <Link href="/signup" className="font-bold text-[#426b56] underline decoration-[#9eb2a2] underline-offset-4 transition hover:text-[#20372e]">
              Create a parent account
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
