'use server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getSiteUrl } from '@/lib/site-url'
import { signupSchema } from '@/lib/validation'

const fail = (page: string, msg: string): never =>
  redirect(`/${page}?message=${encodeURIComponent(msg)}`)

export async function signup(form: FormData) {
  const parsed = signupSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) fail('signup', parsed.error.issues[0].message)
  const { email, password, fullName } = parsed.data!
  const site = await getSiteUrl()
  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${site}/auth/callback`,
      data: { full_name: fullName, policy_version: '1.0' },
    },
  })
  if (error) fail('signup', error.message)
  fail('login', 'Check your email to confirm your account.')
}

export async function login(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get('email')),
    password: String(form.get('password')),
  })
  if (error) fail('login', 'Email or password not recognised, or email not confirmed.')
  redirect('/parent/dashboard')
}

export async function requestReset(form: FormData) {
  const site = await getSiteUrl()
  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(String(form.get('email')), {
    redirectTo: `${site}/auth/callback?next=/update-password`,
  })
  if (error) fail('forgot-password', 'We could not send a reset email right now. Please try again later.')
  fail('forgot-password', 'If that account exists, we have sent a reset link.')
}

export async function updatePassword(form: FormData) {
  const password = String(form.get('password'))
  if (password.length < 10) fail('update-password', 'Use at least 10 characters')
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) fail('update-password', error.message)
  redirect('/parent/dashboard')
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
