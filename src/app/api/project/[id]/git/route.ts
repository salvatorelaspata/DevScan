export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { analyzeGit } from '@/lib/git-analyzer'
import { decodeProjectId } from '@/lib/utils'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const projectPath = decodeProjectId(id)
  const gitInfo = await analyzeGit(projectPath)
  return Response.json(gitInfo)
}
