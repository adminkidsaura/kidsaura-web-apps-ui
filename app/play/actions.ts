'use server'
import {
  createDemoId,
  createDefaultGarage,
  demoCars,
  demoCustomOptions,
  getDemoState,
  saveDemoState,
} from '@/lib/demo'

export async function startCarGameRound(childId: string): Promise<{ roundId: string | null; error: string | null }> {
  const state = await getDemoState()
  if (!state.children.some((child) => child.id === childId)) return { roundId: null, error: 'Choose a learner first.' }
  const roundId = createDemoId()
  state.activeRound = { id: roundId, childId }
  await saveDemoState(state)
  return { roundId, error: null }
}

export async function finishCarGameRound(roundId: string, collected: number): Promise<{ earned: number; balance: number; error: string | null }> {
  if (!Number.isInteger(collected) || collected < 0 || collected > 10000) {
    return { earned: 0, balance: 0, error: 'Could not save this drive.' }
  }
  const state = await getDemoState()
  if (state.activeRound?.id !== roundId) return { earned: 0, balance: 0, error: 'This demo drive has expired.' }
  const garage = state.garages[state.activeRound.childId] ?? createDefaultGarage()
  const earned = collected
  garage.balance += earned
  state.garages[state.activeRound.childId] = garage
  state.activeRound = null
  await saveDemoState(state)
  return { earned, balance: garage.balance, error: null }
}

export async function purchaseCarGameCar(childId: string, carId: string): Promise<{ ok: boolean; balance: number; selectedCar?: string; error?: string }> {
  const state = await getDemoState()
  const price = demoCars[carId as keyof typeof demoCars]
  const garage = state.garages[childId]
  if (!garage || price === undefined) return { ok: false, balance: garage?.balance ?? 0, error: 'That car is not available.' }
  if (!garage.unlocked_cars.includes(carId) && garage.balance < price) {
    return { ok: false, balance: garage.balance, error: 'Collect more coins to unlock this car.' }
  }
  if (!garage.unlocked_cars.includes(carId)) {
    garage.balance -= price
    garage.unlocked_cars.push(carId)
  }
  garage.selected_car = carId
  await saveDemoState(state)
  return { ok: true, balance: garage.balance, selectedCar: carId }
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
  const state = await getDemoState()
  const price = demoCustomOptions[category]?.[optionId]
  const garage = state.garages[childId]
  if (!garage || price === undefined) return { ok: false, balance: garage?.balance ?? 0, error: 'That car style is not available.' }
  const unlocked = garage.unlocked_options.some((option) => option.category === category && option.option_id === optionId)
  if (!unlocked && garage.balance < price) return { ok: false, balance: garage.balance, error: 'Collect more coins to unlock this style.' }
  if (!unlocked) {
    garage.balance -= price
    garage.unlocked_options.push({ category, option_id: optionId })
  }
  garage.selected_customizations[category] = optionId
  await saveDemoState(state)
  return {
    ok: true,
    balance: garage.balance,
    selected_customizations: garage.selected_customizations,
    unlocked_options: garage.unlocked_options,
  }
}
