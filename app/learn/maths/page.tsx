import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { startCategoryQuiz } from './actions'
import { logout } from '@/app/(auth)/actions'

const categories = [
  { slug: 'counting', name: 'Counting', description: 'Count playful objects and practise number recognition.', symbol: '123' },
  { slug: 'addition', name: 'Addition', description: 'Put numbers together and discover how many there are altogether.', symbol: '+' },
  { slug: 'subtraction', name: 'Subtraction', description: 'Take some away and find out how many are left.', symbol: '−' },
  { slug: 'comparison', name: 'Comparing Numbers', description: 'Compare, order, and find one or two more or less.', symbol: '⇄' },
  { slug: 'shapes', name: 'Shapes and Geometry', description: 'Explore 2D shapes, sides, corners, objects, and patterns.', symbol: '△' },
] as const

const classCategories = [
  { slug: 'addition', name: 'Addition', description: 'Practise adding numbers at your class level.', symbol: '+' },
  { slug: 'subtraction', name: 'Subtraction', description: 'Practise taking numbers away at your class level.', symbol: '−' },
  { slug: 'multiplication', name: 'Multiplication', description: 'Build confidence with multiplication facts.', symbol: '×' },
  { slug: 'division', name: 'Division', description: 'Share numbers equally and practise division.', symbol: '÷' },
  { slug: 'rounding', name: 'Rounding', description: 'Round numbers to the nearest ten or hundred.', symbol: '≈' },
  { slug: 'place-value', name: 'Place Value', description: 'Explore the value of digits in larger numbers.', symbol: '123' },
  { slug: 'area-perimeter', name: 'Area and Perimeter', description: 'Find the area and perimeter of triangles, squares, rectangles, and circles.', symbol: '▱' },
  { slug: 'squares', name: 'Square Numbers', description: 'Find the square of numbers from 11 to 99.', symbol: 'x²' },
  { slug: 'mixed-test', name: 'Take Test', description: 'Try 30 mixed maths questions in a timed test.', symbol: '✓' },
] as const
const allCategories = [...categories, ...classCategories]

export default async function Maths({ searchParams }: { searchParams: Promise<{ child?: string; category?: string; unavailable?: string }> }) {
  const { child, category: categoryParam, unavailable } = await searchParams
  const { supabase, userId } = await requireUser()
  const { data: children } = await supabase
    .from('child_profiles').select('id, display_name, grade').eq('parent_id', userId)
  const selectedChild = children?.find((profile) => profile.id === child)
    ?? (children?.length === 1 ? children[0] : undefined)
  const quickStartChild = selectedChild ?? (children?.length === 1 ? children[0] : undefined)
  const isInfantsGrade = selectedChild?.grade === 'Junior Infants' || selectedChild?.grade === 'Senior Infants'
  const classNumber = selectedChild?.grade ? Number.parseInt(selectedChild.grade, 10) : 0
  const isClassGrade = classNumber >= 1 && classNumber <= 6
  const requestedCategory = allCategories.find((item) => item.slug === categoryParam)
  const unavailableForClass = requestedCategory && isClassGrade && (
    (requestedCategory.slug === 'multiplication' && classNumber < 3)
    || (['division', 'rounding', 'place-value', 'area-perimeter', 'mixed-test'].includes(requestedCategory.slug) && classNumber < 4)
    || (requestedCategory.slug === 'squares' && classNumber !== 6)
  )
  const unavailableForOtherGrades = requestedCategory && !isClassGrade && (
    ['multiplication', 'division', 'rounding', 'place-value', 'area-perimeter', 'squares', 'mixed-test'].includes(requestedCategory.slug)
  )
  const category = (selectedChild?.grade === 'Senior Infants' && requestedCategory?.slug === 'counting')
    || (!isInfantsGrade && (requestedCategory?.slug === 'comparison' || requestedCategory?.slug === 'shapes'))
    || unavailableForClass
    || unavailableForOtherGrades
    ? undefined
    : requestedCategory
  const visibleCategories = isClassGrade
    ? classCategories.filter((item) => {
      if (item.slug === 'multiplication') return classNumber >= 3
      if (['division', 'rounding', 'place-value', 'area-perimeter', 'mixed-test'].includes(item.slug)) return classNumber >= 4
      if (item.slug === 'squares') return classNumber === 6
      return item.slug === 'addition' || item.slug === 'subtraction'
    })
    : isInfantsGrade
    ? categories.filter((item) => selectedChild?.grade !== 'Senior Infants' || item.slug !== 'counting')
    : categories.filter((item) => item.slug !== 'comparison' && item.slug !== 'shapes')
  const learnerQuery = quickStartChild ? `?child=${quickStartChild.id}` : ''
  const { data: activities } = selectedChild && category
    ? await supabase.from('activities').select('id, title, topic_id').eq('is_published', true).order('title')
    : { data: null }
  const { data: topics } = activities?.length
    ? await supabase.from('topics').select('id, slug').in('id', [...new Set(activities.map((activity) => activity.topic_id))])
    : { data: null }
  const topicSlugs = new Map(topics?.map((topic) => [topic.id, topic.slug]))
  const isJuniorGarden = (activity: NonNullable<typeof activities>[number]) => (
    selectedChild?.grade === 'Junior Infants'
    && topicSlugs.get(activity.topic_id) === 'junior-infants-number-garden'
  )
  const isSeniorInfantsPractice = (activity: NonNullable<typeof activities>[number]) => (
    selectedChild?.grade === 'Senior Infants'
    && topicSlugs.get(activity.topic_id) === 'senior-infants-number-practice'
  )
  const isInfantsNumberExploration = (activity: NonNullable<typeof activities>[number]) => (
    isInfantsGrade && topicSlugs.get(activity.topic_id) === 'infants-number-exploration'
  )
  const isClassMathsPractice = (activity: NonNullable<typeof activities>[number]) => (
    isClassGrade && topicSlugs.get(activity.topic_id) === 'class-maths-practice'
  )
  const visibleActivities = activities?.filter((activity) => (
    topicSlugs.get(activity.topic_id) === category?.slug
    || isJuniorGarden(activity)
    || isSeniorInfantsPractice(activity)
    || isInfantsNumberExploration(activity)
    || isClassMathsPractice(activity)
  ))
  return (
    <main className="min-h-screen bg-[#f4f7f1] text-[#21372e]">
      <header className="border-b border-[#dce4da] bg-[#fffefa]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="KidsAura home">
            <span className="grid size-10 place-items-center rounded-full bg-[#f7c95c] font-serif text-xl font-bold text-[#233c32]">K</span>
            <span className="font-serif text-xl font-bold">KidsAura</span>
          </Link>
          <nav aria-label="Parent navigation" className="order-3 flex w-full items-center gap-6 overflow-x-auto text-sm sm:order-none sm:w-auto">
            <Link href={`/parent/dashboard${learnerQuery}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Overview</Link>
            <Link href="/parent/children" className="py-2 text-[#607168] transition hover:text-[#21372e]">Children</Link>
            <Link href={`/learn${learnerQuery}`} className="border-b-2 border-[#bd6849] py-2 font-bold text-[#21372e]">Learn</Link>
            <Link href={`/points${learnerQuery}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Points</Link>
            <Link href={`/play${learnerQuery}`} className="py-2 text-[#607168] transition hover:text-[#21372e]">Play</Link>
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
        <div className="mt-8 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#bd6849]">Maths activities</p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-[#21372e] sm:text-5xl">{category ? category.name : 'Maths World'}</h1>
          <p className="mt-3 leading-7 text-[#607168]">{selectedChild && category ? `Start a ${category.name.toLowerCase()} activity for ${selectedChild.display_name}.` : category ? `Choose a player to start ${category.name.toLowerCase()}.` : isClassGrade ? `Choose a maths skill for ${selectedChild?.grade}. Questions are tailored to their class level.` : 'Choose a maths activity to get started.'}</p>
        </div>

        {!category && !quickStartChild ? (
          children?.length ? (
            <section aria-label="Choose a child for maths" className="mt-9 max-w-3xl">
              <h2 className="font-serif text-2xl font-bold">Who is learning?</h2>
              <ul className="mt-4 divide-y divide-[#dce4da] border-y border-[#cfd9cf]">
                {children.map((profile) => (
                  <li key={profile.id}>
                    <Link href={`/learn/maths?child=${profile.id}`} className="flex min-h-20 items-center justify-between gap-5 py-4 font-semibold text-[#30483b] transition hover:bg-white/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#527c63]/20">
                      <span>{profile.display_name}</span><span aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <section className="mt-9 max-w-2xl border-y border-[#cfd9cf] py-10">
              <h2 className="font-serif text-2xl font-bold">Add a player to get started</h2>
              <p className="mt-2 leading-7 text-[#607168]">Create a child profile first, then return to choose their activities.</p>
              <Link href="/parent/children" className="mt-5 inline-flex rounded-md bg-[#23483c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315e4f]">Add a child profile</Link>
            </section>
          )
        ) : !category ? (
          <section aria-label="Maths categories" className="mt-9 max-w-4xl">
            <ul className="divide-y divide-[#dce4da] border-y border-[#cfd9cf]">
              {visibleCategories.map((item) => (
                <li key={item.slug}>
                  {quickStartChild ? (
                    <form action={startCategoryQuiz.bind(null, item.slug, quickStartChild.id)}>
                      <button type="submit" className="group flex min-h-28 w-full items-center justify-between gap-5 py-5 text-left transition hover:bg-white/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#527c63]/20">
                        <span className="flex min-w-0 items-center gap-4">
                          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#e6eee5] font-serif text-3xl font-bold text-[#426b56] transition group-hover:bg-[#d9e8d8]">{item.symbol}</span>
                          <span>
                            <span className="block font-serif text-2xl font-bold text-[#263d32]">{item.name}</span>
                            <span className="mt-1 block max-w-lg text-sm leading-6 text-[#607168]">{item.description}</span>
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-bold text-[#426b56]">Start <span aria-hidden="true" className="text-xl">→</span></span>
                      </button>
                    </form>
                  ) : (
                    <Link href={`/learn/maths?category=${item.slug}${child ? `&child=${child}` : ''}`} className="group flex min-h-28 items-center justify-between gap-5 py-5 transition hover:bg-white/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#527c63]/20">
                      <span className="flex min-w-0 items-center gap-4">
                        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#e6eee5] font-serif text-3xl font-bold text-[#426b56] transition group-hover:bg-[#d9e8d8]">{item.symbol}</span>
                        <span>
                          <span className="block font-serif text-2xl font-bold text-[#263d32]">{item.name}</span>
                          <span className="mt-1 block max-w-lg text-sm leading-6 text-[#607168]">{item.description}</span>
                        </span>
                      </span>
                      <span aria-hidden="true" className="shrink-0 text-xl font-bold text-[#426b56]">→</span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            {quickStartChild && classNumber >= 4 && (
              <Link href={`/learn/maths/formulas?child=${quickStartChild.id}`} className="mt-5 flex min-h-24 items-center justify-between gap-5 rounded-2xl border border-[#cfd9cf] bg-[#fffefa] px-5 py-4 transition hover:border-[#9eb2a2] hover:bg-white focus:outline-none focus-visible:ring-4 focus-visible:ring-[#527c63]/20">
                <span>
                  <span className="block font-serif text-2xl font-bold text-[#263d32]">Formulas</span>
                  <span className="mt-1 block text-sm leading-6 text-[#607168]">A quick reference for area and perimeter.</span>
                </span>
                <span aria-hidden="true" className="text-xl font-bold text-[#426b56]">→</span>
              </Link>
            )}
          </section>
        ) : !selectedChild ? (
          children?.length ? (
            <section aria-label="Choose a child for maths" className="mt-9 max-w-3xl">
              <Link href="/learn/maths" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#526b5c] transition hover:text-[#21372e]">
                <span aria-hidden="true">←</span> All Maths categories
              </Link>
              <ul className="divide-y divide-[#dce4da] border-y border-[#cfd9cf]">
                {children.map((profile) => (
                  <li key={profile.id}>
                    <form action={startCategoryQuiz.bind(null, category.slug, profile.id)}>
                      <button type="submit" className="group flex min-h-20 w-full items-center justify-between gap-5 py-4 text-left transition hover:bg-white/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#527c63]/20">
                        <span className="flex min-w-0 items-center gap-4">
                          <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-[#e6eee5] font-serif text-lg font-bold text-[#426b56]">{profile.display_name.slice(0, 1).toUpperCase()}</span>
                          <span className="truncate text-lg font-semibold text-[#263d32]">{profile.display_name}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-3 text-sm font-bold text-[#426b56]">Start <span aria-hidden="true" className="text-lg">→</span></span>
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <section className="mt-9 max-w-2xl border-y border-[#cfd9cf] py-10">
              <h2 className="font-serif text-2xl font-bold">Add a player to get started</h2>
              <p className="mt-2 leading-7 text-[#607168]">Create a child profile first, then return to choose their activities.</p>
              <Link href="/parent/children" className="mt-5 inline-flex rounded-md bg-[#23483c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315e4f]">Add a child profile</Link>
            </section>
          )
        ) : visibleActivities?.length ? (
          <section aria-label="Available maths activities" className="mt-9 max-w-4xl">
            <p className="mb-4 text-sm font-semibold text-[#607168]">{category.name} · {selectedChild.display_name}</p>
            <form action={startCategoryQuiz.bind(null, category.slug, selectedChild.id)}>
              <button type="submit" className="group flex min-h-24 w-full items-center justify-between gap-5 rounded-2xl border border-[#cfd9cf] bg-[#fffefa] px-5 py-4 text-left transition hover:bg-white focus:outline-none focus-visible:ring-4 focus-visible:ring-[#527c63]/20">
                <span className="flex items-center gap-4">
                  <span aria-hidden="true" className="grid size-12 place-items-center rounded-xl bg-[#e6eee5] font-serif text-xl font-bold text-[#426b56]">{category.symbol}</span>
                  <span>
                    <span className="block font-semibold text-[#263d32]">{isJuniorGarden(visibleActivities[0]) ? 'Number Garden' : isSeniorInfantsPractice(visibleActivities[0]) ? 'Number Practice: Senior Infants' : isInfantsNumberExploration(visibleActivities[0]) ? 'Number and Shape Explorer' : `Start ${category.name}`}</span>
                    <span className="mt-1 block text-sm text-[#607168]">{isJuniorGarden(visibleActivities[0]) || isInfantsNumberExploration(visibleActivities[0]) ? 'A fresh set of 10 questions' : isSeniorInfantsPractice(visibleActivities[0]) ? 'Numbers 11 to 99 with 1 to 9' : isClassMathsPractice(visibleActivities[0]) ? `10 questions for ${selectedChild.grade}` : 'Your activity will begin now.'}</span>
                  </span>
                </span>
                <span aria-hidden="true" className="text-xl font-bold text-[#426b56]">→</span>
              </button>
            </form>
          </section>
        ) : (
          <section aria-label="No activities available" className="mt-9 max-w-2xl border-y border-[#cfd9cf] py-10">
            <h2 className="font-serif text-2xl font-bold">{unavailable ? 'Could not start this activity' : 'No activities available yet'}</h2>
            <p className="mt-2 leading-7 text-[#607168]">There are no {category?.name.toLowerCase()} activities for this player yet. Try another category or come back later.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={`/learn/maths?category=${category?.slug}`} className="inline-flex rounded-md border border-[#b8c5bb] bg-[#fffefa] px-5 py-3 text-sm font-bold text-[#30483b] transition hover:bg-white focus:outline-none focus:ring-4 focus:ring-[#527c63]/20">
                Choose another player
              </Link>
              <Link href="/learn/maths" className="inline-flex rounded-md bg-[#23483c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315e4f]">
                All Maths categories
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
