import { z } from 'zod'

export const signupSchema = z.object({
  fullName: z.string().trim().min(1).max(80),
  email: z.email(),
  password: z.string().min(10, 'Use at least 10 characters'),
  consent: z.literal('on', { error: 'Please accept the privacy policy' }),
})

export const grades = [
  'Junior Infants',
  'Senior Infants',
  '1st Class',
  '2nd Class',
  '3rd Class',
  '4th Class',
  '5th Class',
  '6th Class',
] as const

export const childSchema = z.object({
  display_name: z.string().trim().min(1).max(30),
  grade: z.enum(grades),
})
