export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { getSystemInfo } from '@/lib/system-info'

export async function GET() {
  const info = getSystemInfo()
  return Response.json({
    ...info,
    scanPaths: (process.env.SCAN_PATHS ?? '/Users').split(',').map((p) => p.trim()),
  })
}
