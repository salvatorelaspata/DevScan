import { Badge } from '@/components/ui/badge'
import { GitBranch, GitCommit, AlertCircle } from 'lucide-react'
import type { GitStatus } from '@/types'

interface GitStatusBadgeProps {
  status: GitStatus
  ahead?: number
  behind?: number
}

export function GitStatusBadge({ status, ahead, behind }: GitStatusBadgeProps) {
  if (status === 'no-git') {
    return (
      <Badge variant="muted" className="gap-1">
        <AlertCircle className="h-3 w-3" />
        no git
      </Badge>
    )
  }

  if (status === 'dirty') {
    return (
      <Badge variant="warning" className="gap-1">
        <GitCommit className="h-3 w-3" />
        dirty
        {(ahead ?? 0) > 0 && <span>↑{ahead}</span>}
        {(behind ?? 0) > 0 && <span>↓{behind}</span>}
      </Badge>
    )
  }

  return (
    <Badge variant="success" className="gap-1">
      <GitBranch className="h-3 w-3" />
      clean
      {(ahead ?? 0) > 0 && <span>↑{ahead}</span>}
      {(behind ?? 0) > 0 && <span>↓{behind}</span>}
    </Badge>
  )
}
