'use server'
import { requireUser } from '@/lib/auth'

export async function submitAnswer(attempt: string, question: string, option: string | null, num: number | null) {
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('submit_answer', {
    p_attempt: attempt, p_question: question, p_option: option, p_number: num,
  })
  if (error) throw new Error('Could not save that answer')
  return data as { correct: boolean; explanation: string; correct_answer: string; finished: boolean }
}
