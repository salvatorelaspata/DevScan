export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { getCachedProjects } from '@/lib/scanner'

export async function GET() {
  const { projects, lastScan } = getCachedProjects()
  return Response.json({ projects, lastScan })
}
