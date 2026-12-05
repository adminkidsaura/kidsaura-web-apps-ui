'use server'

import { requireUser } from '@/lib/auth'

export async function startCarGameRound(childId: string): Promise<{ roundId: string | null; error: string | null }> {
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('start_car_game_round', { p_child: childId })
  if (error || !data) return { roundId: null, error: 'Could not start this drive. Please try again.' }
  return { roundId: data, error: null }
}

export async function finishCarGameRound(roundId: string, collected: number): Promise<{ earned: number; balance: number; error: string | null }> {
  if (!Number.isInteger(collected) || collected < 0 || collected > 10000) {
    return { earned: 0, balance: 0, error: 'Could not save this drive.' }
  }
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('finish_car_game_round', {
    p_round: roundId,
    p_collected: collected,
  })
  if (error || !data) return { earned: 0, balance: 0, error: 'Your coins could not be saved. Please try again.' }
  const result = data as { earned: number; balance: number }
  return { earned: result.earned, balance: result.balance, error: null }
}

export async function purchaseCarGameCar(childId: string, carId: string): Promise<{ ok: boolean; balance: number; selectedCar?: string; error?: string }> {
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('purchase_car_game_car', {
    p_child: childId,
    p_car: carId,
  })
  if (error || !data) return { ok: false, balance: 0, error: 'Could not update your garage. Please try again.' }
  return data as { ok: boolean; balance: number; selected_car?: string; error?: string }
}

export async function saveCarGameCustomization(
  childId: string,
  category: string,
  optionId: string,
): Promise<{
  ok: boolean
  balance: number
  selected_customizations?: Record<string, string>
  unlocked_options?: { category: string; option_id: string }[]
  error?: string
}> {
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('save_car_game_customization', {
    p_child: childId,
    p_category: category,
    p_option: optionId,
  })
  if (error || !data) return { ok: false, balance: 0, error: 'Could not save this car change.' }
  return data as {
    ok: boolean
    balance: number
    selected_customizations?: Record<string, string>
    unlocked_options?: { category: string; option_id: string }[]
    error?: string
  }
}
