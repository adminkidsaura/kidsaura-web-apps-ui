import { revalidatePath } from 'next/cache'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { resetDemoState } from '@/lib/demo'

async function resetDemo() {
  'use server'
  await resetDemoState()
  revalidatePath('/parent/children')
  revalidatePath('/parent/dashboard')
  revalidatePath('/play')
  redirect('/parent/dashboard')
}

export default function Settings() {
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
            <Link href="/play" className="py-2 text-[#607168] transition hover:text-[#21372e]">Play</Link>
            <span aria-current="page" className="border-b-2 border-[#bd6849] py-2 font-bold text-[#21372e]">Settings</span>
          </nav>
          <Link href="/" className="rounded-md border border-[#cbd6cc] px-4 py-2 text-sm font-semibold text-[#40564a] transition hover:border-[#809688] hover:bg-[#f4f7f1] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20">
            Demo home
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 pb-16 pt-9 sm:px-8 sm:pt-12">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Parent space</p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">Account settings</h1>
          <p className="mt-3 leading-7 text-[#607168]">Manage your account and family data.</p>
        </div>

        <section aria-labelledby="demo-reset-heading" className="mt-12 max-w-3xl border-t border-[#cfd9cf] pt-6">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Demo data</p>
          <h2 id="demo-reset-heading" className="mt-2 font-serif text-2xl font-bold">Reset the demo</h2>
          <p className="mt-3 max-w-2xl leading-7 text-[#596b62]">
            Restore the sample learner, quiz history, and car garage in this browser.
          </p>
          <form action={resetDemo} className="mt-6">
            <button className="min-h-12 rounded-md bg-[#23483c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315e4f] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25">
              Reset demo data
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}
