import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { logout } from '@/app/(auth)/actions'

export default async function PlayPage() {
  await requireUser()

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
            <Link href="/parent/children" className="py-2 text-[#607168] transition hover:text-[#21372e]">Children</Link>
            <Link href="/learn" className="py-2 text-[#607168] transition hover:text-[#21372e]">Learn</Link>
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

      <div className="mx-auto max-w-6xl px-5 pb-16 pt-9 sm:px-8 sm:pt-12">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Play</p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">Coming soon</h1>
      </div>
    </main>
  )
}
