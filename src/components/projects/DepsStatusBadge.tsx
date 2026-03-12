import { Badge } from '@/components/ui/badge'
import { Package, AlertTriangle, CheckCircle } from 'lucide-react'

interface DepsStatusBadgeProps {
  outdatedCount: number
  vulnerabilities?: number
}

export function DepsStatusBadge({ outdatedCount, vulnerabilities = 0 }: DepsStatusBadgeProps) {
  if (vulnerabilities > 0) {
    return (
      <Badge variant="error" className="gap-1">
        <AlertTriangle className="h-3 w-3" />
        {vulnerabilities} vuln
      </Badge>
    )
  }

  if (outdatedCount === 0) {
    return (
      <Badge variant="success" className="gap-1">
        <CheckCircle className="h-3 w-3" />
        up to date
      </Badge>
    )
  }

  const variant = outdatedCount <= 5 ? 'warning' : 'error'
  return (
    <Badge variant={variant} className="gap-1">
      <Package className="h-3 w-3" />
      {outdatedCount} outdated
    </Badge>
  )
}
