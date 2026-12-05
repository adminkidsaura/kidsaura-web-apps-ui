import { headers } from 'next/headers'

export async function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL
  if (configuredUrl) return new URL(configuredUrl).origin

  const origin = (await headers()).get('origin')
  if (!origin) throw new Error('Set NEXT_PUBLIC_SITE_URL for authentication redirects.')

  const parsedOrigin = new URL(origin)
  if (parsedOrigin.protocol !== 'https:' && parsedOrigin.protocol !== 'http:') {
    throw new Error('Authentication redirect origin must use HTTP or HTTPS.')
  }
  return parsedOrigin.origin
}