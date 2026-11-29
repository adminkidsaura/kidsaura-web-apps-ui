import { requestReset } from '../actions'

export default async function Forgot({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams
  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-bold">Reset your password</h1>
      {message && <p role="status" className="my-3">{message}</p>}
      <form action={requestReset} className="mt-4 grid gap-3">
        <label>Email<input name="email" type="email" required className="w-full rounded border p-2" /></label>
        <button className="rounded bg-indigo-700 p-3 text-white">Send link</button>
      </form>
    </main>
  )
}
