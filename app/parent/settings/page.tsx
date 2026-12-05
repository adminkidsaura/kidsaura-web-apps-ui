import { redirect } from 'next/navigation'
import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { adminClient } from '@/lib/supabase/admin'
import { logout } from '@/app/(auth)/actions'

async function deleteAccount(form: FormData) {
  'use server'
  const { supabase, userId } = await requireUser()
  if (form.get('confirm') !== 'DELETE') redirect('/parent/settings')
  const { error } = await adminClient().auth.admin.deleteUser(userId)
  if (error) throw new Error('Could not delete the account')
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/')
}

export default async function Settings() {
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
            <Link href="/points" className="py-2 text-[#607168] transition hover:text-[#21372e]">Points</Link>
            <Link href="/play" className="py-2 text-[#607168] transition hover:text-[#21372e]">Play</Link>
            <span aria-current="page" className="border-b-2 border-[#bd6849] py-2 font-bold text-[#21372e]">Settings</span>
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
          <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">Account settings</h1>
          <p className="mt-3 leading-7 text-[#607168]">Manage your account and family data.</p>
        </div>

        <section aria-labelledby="delete-account-heading" className="mt-12 max-w-3xl border-t-2 border-[#ad5844] pt-6">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#a94937]">Permanent action</p>
          <h2 id="delete-account-heading" className="mt-2 font-serif text-2xl font-bold text-[#733f32]">Delete your account</h2>
          <p className="mt-3 max-w-2xl leading-7 text-[#596b62]">
            This permanently deletes your account, all child profiles, and their quiz results. This cannot be undone.
          </p>
          <form action={deleteAccount} className="mt-7 grid max-w-md gap-4">
            <label htmlFor="confirm-delete" className="grid gap-2 text-sm font-semibold text-[#30463c]">
              Type <span className="font-mono text-[#873b2d]">DELETE</span> to confirm
              <input
                id="confirm-delete"
                name="confirm"
                autoComplete="off"
                required
                className="h-12 w-full rounded-md border border-[#c8d0c8] bg-[#fffefa] px-4 text-base font-normal text-[#20372e] outline-none transition focus:border-[#a94937] focus:ring-4 focus:ring-[#a94937]/15"
                placeholder="DELETE"
              />
            </label>
            <button className="min-h-12 rounded-md bg-[#a94937] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#873b2d] focus:outline-none focus:ring-4 focus:ring-[#a94937]/25">
              Permanently delete account
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}
