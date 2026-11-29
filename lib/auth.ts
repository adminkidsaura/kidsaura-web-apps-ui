import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function requireUser() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) redirect('/login')
  return { supabase, userId: data.claims.sub }
}

export async function requireAdmin() {
  const ctx = await requireUser()
  const { data: isAdmin } = await ctx.supabase.rpc('is_admin')
  if (!isAdmin) redirect('/parent/dashboard')
  return ctx
}
