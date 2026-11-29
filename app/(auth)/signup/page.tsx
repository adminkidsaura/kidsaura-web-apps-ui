import Link from 'next/link'
import { signup } from '../actions'

export default async function Signup({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams
  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-bold">Create a parent account</h1>
      {message && <p role="status" className="my-3">{message}</p>}
      <form action={signup} className="mt-4 grid gap-3">
        <label>Your name<input name="fullName" required className="w-full rounded border p-2" /></label>
        <label>Email<input name="email" type="email" required className="w-full rounded border p-2" /></label>
        <label>Password<input name="password" type="password" minLength={10} required className="w-full rounded border p-2" /></label>
        <label><input name="consent" type="checkbox" required /> I am the parent or guardian and accept the <Link href="/privacy" className="underline">privacy policy</Link></label>
        <button className="rounded bg-indigo-700 p-3 font-semibold text-white">Sign up</button>
      </form>
    </main>
  )
}
