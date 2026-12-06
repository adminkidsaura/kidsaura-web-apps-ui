'use server'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'

const categories = ['counting', 'addition', 'subtraction', 'comparison', 'shapes', 'multiplication', 'division', 'rounding', 'place-value', 'area-perimeter', 'squares', 'mixed-test'] as const

async function launchCategoryQuiz(category: string, childId?: string) {
  if (!categories.includes(category as typeof categories[number])) redirect('/learn/maths')

  const { supabase, userId } = await requireUser()
  const { data: children, error: childrenError } = await supabase
    .from('child_profiles')
    .select('id, grade')
    .eq('parent_id', userId)
    .order('created_at')
  if (childrenError) throw new Error('Could not load child profiles')

  const selectedChild = childId
    ? children?.find((child) => child.id === childId)
    : children?.length === 1 ? children[0] : undefined
  if (!selectedChild) {
    if (!children?.length) redirect('/parent/children')
    redirect(`/learn/maths?category=${category}`)
  }
  const infantsGrade = selectedChild.grade === 'Junior Infants' || selectedChild.grade === 'Senior Infants'
  const classNumber = Number.parseInt(selectedChild.grade, 10)
  const isClassGrade = classNumber >= 1 && classNumber <= 6
  const classOnlyCategory = ['multiplication', 'division', 'rounding', 'place-value', 'area-perimeter', 'squares', 'mixed-test'].includes(category)
  if (isClassGrade) {
    const allowed = category === 'addition' || category === 'subtraction'
      || (category === 'multiplication' && classNumber >= 3)
      || (['division', 'rounding', 'place-value', 'area-perimeter'].includes(category) && classNumber >= 4)
      || (category === 'squares' && classNumber === 6)
      || (category === 'mixed-test' && classNumber >= 4)
    if (!allowed) redirect(`/learn/maths?child=${selectedChild.id}`)
  } else if (classOnlyCategory) {
    redirect(`/learn/maths?child=${selectedChild.id}`)
  }
  if ((category === 'comparison' || category === 'shapes') && !infantsGrade) {
    redirect(`/learn/maths?child=${selectedChild.id}`)
  }
  if (selectedChild.grade === 'Senior Infants' && category === 'counting') {
    redirect(`/learn/maths?child=${selectedChild.id}`)
  }
  if (category === 'shapes') {
    redirect(`/learn/maths/shapes?child=${selectedChild.id}`)
  }

  const { data: activities, error: activitiesError } = await supabase
    .from('activities')
    .select('id, topic_id')
    .eq('is_published', true)
    .order('title')
  if (activitiesError) throw new Error('Could not load maths activities')

  const topicIds = [...new Set((activities ?? []).map((activity) => activity.topic_id))]
  const { data: topics, error: topicsError } = topicIds.length
    ? await supabase.from('topics').select('id, slug').in('id', topicIds)
    : { data: [], error: null }
  if (topicsError) throw new Error('Could not load maths topics')

  const topicSlugs = new Map((topics ?? []).map((topic) => [topic.id, topic.slug]))
  const isInfantsConceptCategory = category === 'comparison' || category === 'shapes'
  const matchingActivities = (activities ?? []).filter((activity) => (
    topicSlugs.get(activity.topic_id) === category
    || (selectedChild.grade === 'Junior Infants' && topicSlugs.get(activity.topic_id) === 'junior-infants-number-garden')
    || (selectedChild.grade === 'Senior Infants' && topicSlugs.get(activity.topic_id) === 'senior-infants-number-practice')
    || (infantsGrade && isInfantsConceptCategory && topicSlugs.get(activity.topic_id) === 'infants-number-exploration')
    || (isClassGrade && topicSlugs.get(activity.topic_id) === 'class-maths-practice')
  ))
  const activity = isInfantsConceptCategory && infantsGrade
    ? matchingActivities.find((item) => topicSlugs.get(item.topic_id) === 'infants-number-exploration')
    : selectedChild.grade === 'Junior Infants'
    ? matchingActivities.find((item) => topicSlugs.get(item.topic_id) === 'junior-infants-number-garden') ?? matchingActivities[0]
    : selectedChild.grade === 'Senior Infants'
      ? matchingActivities.find((item) => topicSlugs.get(item.topic_id) === 'senior-infants-number-practice') ?? matchingActivities[0]
    : isClassGrade
      ? matchingActivities.find((item) => topicSlugs.get(item.topic_id) === 'class-maths-practice')
    : matchingActivities[0]

  if (!activity) redirect(`/learn/maths?category=${category}&child=${selectedChild.id}&unavailable=1`)

  const { data, error } = await supabase.rpc('start_attempt', {
    p_child: selectedChild.id,
    p_activity: activity.id,
    p_category: category,
  })
  if (error) throw new Error('Could not start this quiz')
  redirect(`/play/activity/${activity.id}?attempt=${data}`)
}

export async function startCategoryQuiz(category: string, childId?: string) {
  await launchCategoryQuiz(category, childId)
}

// Retain the former form action signature while a running dev server refreshes.
export async function startQuiz(childId: string, _activityId: string, category: string) {
  await launchCategoryQuiz(category, childId)
}
