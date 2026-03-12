export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { analyzeDocker } from '@/lib/docker-analyzer'
import { decodeProjectId } from '@/lib/utils'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const projectPath = decodeProjectId(id)
  const dockerInfo = await analyzeDocker(projectPath)
  return Response.json(dockerInfo)
}
