export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { scan } from '@/lib/scanner'
import { createSSEResponse } from '@/lib/sse'

export async function GET() {
  const generator = scan()
  return createSSEResponse(generator)
}
