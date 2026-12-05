'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { childSchema } from '@/lib/validation'

export async function addChild(form: FormData) {
  const child = childSchema.parse(Object.fromEntries(form))
  const { supabase, userId } = await requireUser()
  if (process.env.NODE_ENV === 'production') {
    const { data: existingChildren, error: countError } = await supabase
      .from('child_profiles')
      .select('id')
      .eq('parent_id', userId)
      .limit(1)

    if (countError) throw new Error('Could not verify the child profile limit')
    if (existingChildren.length > 0) redirect('/parent/children?limit=1')
  }

  const { error } = await supabase.from('child_profiles').insert(child)
  if (error) throw new Error('Could not add the child profile')
  revalidatePath('/parent/children')
}

export async function deleteChild(form: FormData) {
  const { supabase } = await requireUser()
  const { error } = await supabase.from('child_profiles').delete().eq('id', String(form.get('id')))
  if (error) throw new Error('Could not delete the child profile')
  revalidatePath('/parent/children')
}
