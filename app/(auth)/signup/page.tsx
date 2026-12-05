import Link from 'next/link'
import { signup } from '../actions'

export const instant = false

export default async function Signup({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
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
          <h2 className="font-serif text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">Make room for their next proud moment.</h2>
          <p className="mt-4 hidden max-w-md text-base leading-7 text-white/90 sm:block">Create a parent account to support your child’s learning and celebrate every new skill.</p>
        </div>
        <span className="absolute bottom-0 left-0 right-0 h-2 bg-[#e88d68]" />
      </section>

      <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-[#52645c] transition hover:text-[#20372e]">
            <span aria-hidden="true">←</span> Back to home
          </Link>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#bd6849]">Parent space</p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-[#20372e] sm:text-5xl">Create your account</h1>
          <p className="mt-3 leading-7 text-[#596b62]">Set up your family’s learning space.</p>

          {message && (
            <p role="status" className="mt-6 rounded-lg border border-[#d99a82] bg-[#fff0e8] px-4 py-3 text-sm leading-6 text-[#793f2c]">
              {message}
            </p>
          )}

          <form action={signup} className="mt-7 grid gap-4">
            <label htmlFor="full-name" className="grid gap-2 text-sm font-semibold text-[#30463c]">
              Your name
              <input
                id="full-name"
                name="fullName"
                autoComplete="name"
                required
                className="h-12 w-full rounded-lg border border-[#c8d0c8] bg-white px-4 text-base font-normal text-[#20372e] outline-none transition placeholder:text-[#89968e] focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15"
                placeholder="Your name"
              />
            </label>
            <label htmlFor="signup-email" className="grid gap-2 text-sm font-semibold text-[#30463c]">
              Email address
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="h-12 w-full rounded-lg border border-[#c8d0c8] bg-white px-4 text-base font-normal text-[#20372e] outline-none transition placeholder:text-[#89968e] focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15"
                placeholder="you@example.com"
              />
            </label>
            <label htmlFor="signup-password" className="grid gap-2 text-sm font-semibold text-[#30463c]">
              Password
              <input
                id="signup-password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                required
                className="h-12 w-full rounded-lg border border-[#c8d0c8] bg-white px-4 text-base font-normal text-[#20372e] outline-none transition focus:border-[#527c63] focus:ring-4 focus:ring-[#527c63]/15"
              />
              <span className="font-normal text-[#718078]">Use at least 10 characters.</span>
            </label>
            <label className="mt-1 flex items-start gap-3 text-sm leading-6 text-[#52645c]">
              <input
                name="consent"
                type="checkbox"
                required
                className="mt-1 size-4 shrink-0 accent-[#315e4f] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20"
              />
              <span>
                I am the parent or guardian and accept the{' '}
                <Link href="/privacy" className="font-semibold text-[#426b56] underline decoration-[#9eb2a2] underline-offset-4 transition hover:text-[#20372e]">
                  privacy policy
                </Link>.
              </span>
            </label>
            <button className="mt-2 h-12 rounded-lg bg-[#23483c] px-5 font-bold text-white transition hover:bg-[#315e4f] focus:outline-none focus:ring-4 focus:ring-[#527c63]/30">
              Create parent account
            </button>
          </form>

          <p className="mt-7 border-t border-[#dce1d8] pt-5 text-center text-sm text-[#596b62]">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-[#426b56] underline decoration-[#9eb2a2] underline-offset-4 transition hover:text-[#20372e]">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
