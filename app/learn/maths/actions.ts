'use server'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'

export async function startQuiz(childId: string, activityId: string, category: string) {
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('start_attempt', {
    p_child: childId,
    p_activity: activityId,
    p_category: category,
  })
  if (error) throw new Error('Could not start this quiz')
  redirect(`/play/activity/${activityId}?attempt=${data}`)
}
