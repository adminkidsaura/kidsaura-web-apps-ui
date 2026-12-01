import Link from 'next/link'
import { demoActivities, demoQuestions, getDemoState } from '@/lib/demo'

type QuizAttempt = {
  id: string
  score: number
  question_ids: string[]
  completed_at: string
  child_profiles: { display_name: string }[]
  activities: { title: string }[]
}

export default async function ParentDashboard() {
  const state = await getDemoState()
  const attempts = state.attempts
    .filter((attempt) => attempt.completedAt)
    .sort((left, right) => (right.completedAt ?? '').localeCompare(left.completedAt ?? ''))
    .map((attempt) => ({
      id: attempt.id,
      score: attempt.score ?? 0,
      question_ids: (demoQuestions[attempt.category] ?? []).map((question) => question.id),
      completed_at: attempt.completedAt!,
      child_profiles: [{ display_name: state.children.find((child) => child.id === attempt.childId)?.display_name ?? 'Learner' }],
      activities: [{ title: demoActivities.find((activity) => activity.id === attempt.activityId)?.title ?? 'Maths activity' }],
    }))

  return (
    <main className="min-h-screen bg-[#f4f7f1] text-[#21372e]">
      <header className="border-b border-[#dce4da] bg-[#fffefa]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="KidsAura home">
            <span className="grid size-10 place-items-center rounded-full bg-[#f7c95c] font-serif text-xl font-bold text-[#233c32]">K</span>
            <span className="font-serif text-xl font-bold">KidsAura</span>
          </Link>
          <nav aria-label="Parent navigation" className="order-3 flex w-full items-center gap-6 overflow-x-auto text-sm sm:order-none sm:w-auto">
            <span aria-current="page" className="border-b-2 border-[#bd6849] py-2 font-bold text-[#21372e]">Overview</span>
            <Link href="/parent/children" className="py-2 text-[#607168] transition hover:text-[#21372e]">Children</Link>
            <Link href="/learn" className="py-2 text-[#607168] transition hover:text-[#21372e]">Learn</Link>
            <Link href="/play" className="py-2 text-[#607168] transition hover:text-[#21372e]">Play</Link>
            <Link href="/parent/settings" className="py-2 text-[#607168] transition hover:text-[#21372e]">Settings</Link>
          </nav>
          <Link href="/" className="rounded-md border border-[#cbd6cc] px-4 py-2 text-sm font-semibold text-[#40564a] transition hover:border-[#809688] hover:bg-[#f4f7f1] focus:outline-none focus:ring-4 focus:ring-[#527c63]/20">
            Demo home
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 pb-16 pt-9 sm:px-8 sm:pt-12">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Parent space</p>
            <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">Learning overview</h1>
            <p className="mt-3 max-w-xl leading-7 text-[#607168]">A quick look at the learning moments your family has completed.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/learn" className="rounded-md bg-[#23483c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315e4f] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25">
              Start learning
            </Link>
            <Link href="/parent/children" className="rounded-md border border-[#b8c5bb] bg-[#fffefa] px-5 py-3 text-sm font-bold text-[#30483b] transition hover:bg-white focus:outline-none focus:ring-4 focus:ring-[#527c63]/20">
              Manage children
            </Link>
          </div>
        </div>

        <section className="mt-10" aria-labelledby="recent-quizzes-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#cfd9cf] pb-4">
            <h2 id="recent-quizzes-heading" className="font-serif text-2xl font-bold">Recent quizzes</h2>
            <p className="text-sm text-[#607168]">Latest completed activities</p>
          </div>
          {attempts?.length ? (
            <ul className="divide-y divide-[#dce4da]">
              {attempts.map((attempt: QuizAttempt) => (
                <li key={attempt.id} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-8">
                  <div className="flex min-w-0 items-center gap-4">
                    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#e6eee5] font-serif text-lg font-bold text-[#426b56]">Q</span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#263d32]">{attempt.activities[0]?.title ?? 'Quiz'}</p>
                      <p className="mt-1 text-sm text-[#607168]">For {attempt.child_profiles[0]?.display_name ?? 'Child'}</p>
                    </div>
                  </div>
                  <p className="text-sm text-[#607168] sm:text-right">
                    <span className="font-semibold text-[#30483b]">Score</span>
                    <span className="ml-2">{attempt.score} / {attempt.question_ids.length}</span>
                  </p>
                  <time dateTime={attempt.completed_at} className="text-sm text-[#77867d] sm:min-w-24 sm:text-right">
                    {new Date(attempt.completed_at).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <div className="border-b border-[#dce4da] py-12 text-center">
              <p className="font-serif text-xl font-bold">No finished quizzes yet</p>
              <p className="mt-2 text-sm leading-6 text-[#607168]">When a child completes an activity, their result will show up here.</p>
              <Link href="/learn" className="mt-5 inline-flex rounded-md bg-[#23483c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315e4f]">
                Choose a subject
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
