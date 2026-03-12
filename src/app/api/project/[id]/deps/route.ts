export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { analyzeDeps } from '@/lib/deps-analyzer'
import { decodeProjectId } from '@/lib/utils'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const projectPath = decodeProjectId(id)
  const depsInfo = await analyzeDeps(projectPath)
  return Response.json(depsInfo)
}
