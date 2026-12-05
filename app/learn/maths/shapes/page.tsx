import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import ShapeSafari from '@/components/quiz/ShapeSafari'

type SavedProgress = {
  stars: number
  completed: ('name' | 'sides' | 'detective' | 'match' | 'pattern' | 'builder')[]
  stats: Record<string, { played: number; attempted: number; correct: number; best: number; stars: number }>
  allBonus: boolean
  sound: boolean
}

function readProgress(preferences: unknown): SavedProgress {
  if (!preferences || typeof preferences !== 'object' || Array.isArray(preferences)) return { stars: 0, completed: [], stats: {}, allBonus: false, sound: true }
  const saved = (preferences as Record<string, unknown>).shapeSafari
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return { stars: 0, completed: [], stats: {}, allBonus: false, sound: true }
  const parsed = saved as Partial<SavedProgress>
  const rawStats = parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {}
  const stats = Object.fromEntries(['name', 'sides', 'detective', 'match', 'pattern', 'builder'].flatMap((mode) => {
    const item = rawStats[mode]
    return item && typeof item === 'object' ? [[mode, {
      played: Number.isFinite(item.played) ? Math.max(0, Math.floor(item.played)) : 0,
      attempted: Number.isFinite(item.attempted) ? Math.max(0, Math.floor(item.attempted)) : 0,
      correct: Number.isFinite(item.correct) ? Math.max(0, Math.floor(item.correct)) : 0,
      best: Number.isFinite(item.best) ? Math.max(0, Math.floor(item.best)) : 0,
      stars: Number.isFinite(item.stars) ? Math.max(0, Math.floor(item.stars)) : 0,
    }]] : []
  }))
  return {
    stars: typeof parsed.stars === 'number' && parsed.stars >= 0 ? Math.floor(parsed.stars) : 0,
    completed: Array.isArray(parsed.completed) ? parsed.completed.filter((mode): mode is SavedProgress['completed'][number] => ['name', 'sides', 'detective', 'match', 'pattern', 'builder'].includes(mode)) : [],
    stats,
    allBonus: parsed.allBonus === true,
    sound: parsed.sound !== false,
  }
}

export default async function ShapeSafariPage({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const { child: childId } = await searchParams
  const { supabase, userId } = await requireUser()
  const { data: children } = await supabase.from('child_profiles')
    .select('id, display_name, grade, preferences').eq('parent_id', userId).order('created_at')
  const selected = children?.find((profile) => profile.id === childId)
    ?? (children?.length === 1 ? children[0] : undefined)

  if (!selected) return (
    <main className="min-h-screen bg-[#e6f4ff] px-5 py-10 text-[#24435b]">
      <section className="mx-auto max-w-2xl rounded-3xl bg-white p-7 shadow-lg">
        <Link href="/learn/maths" className="font-bold text-[#557187]">← Back to Maths</Link>
        <h1 className="mt-5 font-serif text-3xl font-black">Who is exploring?</h1>
        {children?.length ? <ul className="mt-4 divide-y divide-[#dce4da] border-y border-[#cfd9cf]">{children.map((profile) => <li key={profile.id}><Link className="block py-5 text-lg font-bold" href={`/learn/maths/shapes?child=${profile.id}`}>{profile.display_name} <span aria-hidden="true">→</span></Link></li>)}</ul> : <p className="mt-3">Add a child profile to start exploring shapes.</p>}
      </section>
    </main>
  )

  const initialProgress = readProgress(selected.preferences)
  return <ShapeSafari childId={selected.id} childName={selected.display_name} initialProgress={initialProgress} />
}
