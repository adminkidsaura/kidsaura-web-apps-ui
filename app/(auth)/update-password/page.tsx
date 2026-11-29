import { updatePassword } from '../actions'

export default async function Update({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams
  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      {message && <p role="status" className="my-3">{message}</p>}
      <form action={updatePassword} className="mt-4 grid gap-3">
        <label>New password<input name="password" type="password" minLength={10} required className="w-full rounded border p-2" /></label>
        <button className="rounded bg-indigo-700 p-3 text-white">Save</button>
      </form>
    </main>
  )
}
