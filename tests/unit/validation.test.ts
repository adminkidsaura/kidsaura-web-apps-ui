import { describe, expect, it } from 'vitest'
import { childSchema } from '../../lib/validation'

describe('childSchema', () => {
  it('accepts a valid child', () => {
    expect(childSchema.safeParse({ display_name: 'Sam', grade: 'Junior Infants' }).success).toBe(true)
  })
  it('rejects an empty name', () => {
    expect(childSchema.safeParse({ display_name: '  ', grade: 'Junior Infants' }).success).toBe(false)
  })
})
