import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const site = process.env.NEXT_PUBLIC_SITE_URL!
  const code = request.nextUrl.searchParams.get('code')
  // Only allow known destinations, to avoid open redirects.
  const next = request.nextUrl.searchParams.get('next') === '/update-password'
    ? '/update-password' : '/parent/dashboard'
  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const version = data.user.user_metadata.policy_version
      const { count } = await supabase.from('consent_records').select('id', { count: 'exact', head: true })
      if (version && !count) {
        await supabase.from('consent_records').insert({ policy_version: version, granted: true })
      }
      return NextResponse.redirect(new URL(next, site))
    }
  }
  return NextResponse.redirect(new URL('/login?message=That+link+did+not+work.+Please+try+again.', site))
}
