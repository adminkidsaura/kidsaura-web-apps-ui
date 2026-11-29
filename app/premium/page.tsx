import Link from 'next/link'

export default function PremiumPage() {
  return (
    <main className="min-h-screen bg-[#f4f7f1] text-[#21372e]">
      <header className="border-b border-[#dce4da] bg-[#fffefa]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="KidsAura home">
            <span className="grid size-10 place-items-center rounded-full bg-[#f7c95c] font-serif text-xl font-bold text-[#233c32]">K</span>
            <span className="font-serif text-xl font-bold">KidsAura</span>
          </Link>
          <Link href="/parent/dashboard" className="text-sm font-semibold text-[#426b56] underline decoration-[#9eb2a2] underline-offset-4 transition hover:text-[#20372e]">
            Parent dashboard
          </Link>
        </div>
      </header>

      <section className="relative isolate flex min-h-[440px] items-center overflow-hidden bg-[#23483c] text-white sm:min-h-[520px]">
        <img
          src="https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=2000&q=85"
          alt=""
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-[#102820]/65" />
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#f7d88e]/50 bg-[#102820]/25 px-4 py-2 text-sm font-bold text-[#f7d88e]">
            <span aria-hidden="true" className="size-2 rounded-full bg-[#f7c95c]" />
            Under construction
          </p>
          <h1 className="mt-6 max-w-3xl font-serif text-5xl font-bold leading-[1.05] sm:text-7xl">
            More room for little learners.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-white/90">
            We’re working on Premium, with space for more child profiles and new ways to support your family’s learning.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/parent/children" className="rounded-full bg-[#f7c95c] px-6 py-3.5 font-bold text-[#233c32] transition hover:bg-[#ffdc83] focus:outline-none focus:ring-4 focus:ring-[#f7d88e]/35">
              Back to child profiles
            </Link>
            <Link href="/parent/dashboard" className="rounded-full border border-white/60 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10 focus:outline-none focus:ring-4 focus:ring-white/25">
              Parent dashboard
            </Link>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-2 bg-[#e88d68]" />
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-5 py-10 sm:grid-cols-2 sm:px-8 sm:py-14">
        <div className="border-t border-[#cfd9cf] pt-5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#bd6849]">For now</p>
          <h2 className="mt-2 font-serif text-2xl font-bold">Your free trial is ready</h2>
          <p className="mt-2 max-w-md leading-7 text-[#607168]">You can keep using your existing child profile and explore the available learning activities.</p>
        </div>
        <div className="flex items-center border-t border-[#cfd9cf] pt-5 sm:justify-end">
          <Link href="/learn" className="inline-flex rounded-full bg-[#23483c] px-6 py-3 font-semibold text-white transition hover:bg-[#315e4f] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25">
            Explore learning <span aria-hidden="true" className="ml-2">→</span>
          </Link>
        </div>
      </section>
    </main>
  )
}