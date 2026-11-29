import 'server-only'
import { createClient } from '@supabase/supabase-js'

// Bypasses Row Level Security. Use only after checking who is asking.
export const adminClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
