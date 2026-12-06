import { NextResponse } from 'next/server'
import { getSite, getTheme } from '@/lib/content'

/**
 * Read-only for now. This is the hook for the future admin panel:
 * add a PUT/PATCH handler here (behind authentication) that saves to a database.
 */
export function GET() {
  return NextResponse.json({ site: getSite(), theme: getTheme() })
}
