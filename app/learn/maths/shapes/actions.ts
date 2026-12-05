'use server'

import { z } from 'zod'
import { requireUser } from '@/lib/auth'

const progressSchema = z.object({
  stars: z.number().int().min(0).max(100_000),
  completed: z.array(z.enum(['name', 'sides', 'detective', 'match', 'pattern', 'builder'])).max(6),
  stats: z.record(z.string(), z.object({
    played: z.number().int().min(0),
    attempted: z.number().int().min(0),
    correct: z.number().int().min(0),
    best: z.number().int().min(0),
    stars: z.number().int().min(0),
  }).strict()).default({}),
  allBonus: z.boolean(),
  sound: z.boolean(),
}).strict()

export async function saveShapeSafariProgress(childId: string, value: unknown) {
  const parsed = progressSchema.safeParse(value)
  if (!parsed.success) throw new Error('Invalid Shape Safari progress')

  const { supabase, userId } = await requireUser()
  const { data: child, error: childError } = await supabase
    .from('child_profiles').select('preferences').eq('id', childId).eq('parent_id', userId).single()
  if (childError || !child) throw new Error('Child profile not found')

  const preferences = child.preferences && typeof child.preferences === 'object' && !Array.isArray(child.preferences)
    ? child.preferences as Record<string, unknown>
    : {}
  const { error } = await supabase.from('child_profiles').update({
    preferences: { ...preferences, shapeSafari: parsed.data },
  }).eq('id', childId).eq('parent_id', userId)
  if (error) throw new Error('Could not save Shape Safari progress')
}
