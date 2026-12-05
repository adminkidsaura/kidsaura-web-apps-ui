'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/auth'

export async function awardAuraPoints(form: FormData) {
  const childId = String(form.get('child_id') ?? '')
  const amount = Number(form.get('amount'))
  const reason = String(form.get('reason') ?? '').trim()
  if (!childId || !Number.isInteger(amount) || amount < 1 || amount > 100 || reason.length < 3 || reason.length > 120) {
    return
  }

  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('award_aura_points', {
    p_child: childId,
    p_amount: amount,
    p_reason: reason,
  })
  if (error || data !== true) throw new Error('Could not award Aura Points')
  revalidatePath('/points')
}

export async function redeemAuraPoints(form: FormData) {
  const childId = String(form.get('child_id') ?? '')
  const amount = Number(form.get('amount'))
  const reward = String(form.get('reward') ?? '').trim()
  if (!childId || !Number.isInteger(amount) || amount < 1 || amount > 10000 || reward.length < 2 || reward.length > 120) {
    return
  }

  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('redeem_aura_points', {
    p_child: childId,
    p_amount: amount,
    p_reward: reward,
  })
  if (error || data !== true) throw new Error('Not enough Aura Points for this reward')
  revalidatePath('/points')
}
