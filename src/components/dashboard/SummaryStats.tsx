import { Card, CardContent } from '@/components/ui/card'
import { FolderGit2, AlertTriangle, GitCommit, CloudUpload, HardDrive } from 'lucide-react'
import type { Project } from '@/types'
import { formatBytes } from '@/lib/utils'

interface SummaryStatsProps {
  projects: Project[]
}

export function SummaryStats({ projects }: SummaryStatsProps) {
  const totalNodeModulesSize = projects.reduce((sum, p) => sum + (p.nodeModulesSize ?? 0), 0)
  const projectsWithOutdated = projects.filter((p) => (p.outdatedCount ?? 0) > 0).length
  const projectsWithDirtyGit = projects.filter((p) => p.gitStatus === 'dirty').length
  const projectsWithUnpushed = projects.filter((p) => p.hasGit).length // placeholder; real ahead count needs full git analysis

  const stats = [
    {
      label: 'Total Projects',
      value: projects.length,
      icon: FolderGit2,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'node_modules Size',
      value: formatBytes(totalNodeModulesSize),
      icon: HardDrive,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10',
    },
    {
      label: 'Outdated Deps',
      value: projectsWithOutdated,
      icon: AlertTriangle,
      color: projectsWithOutdated > 0 ? 'text-yellow-400' : 'text-green-400',
      bg: projectsWithOutdated > 0 ? 'bg-yellow-500/10' : 'bg-green-500/10',
    },
    {
      label: 'Uncommitted Changes',
      value: projectsWithDirtyGit,
      icon: GitCommit,
      color: projectsWithDirtyGit > 0 ? 'text-orange-400' : 'text-green-400',
      bg: projectsWithDirtyGit > 0 ? 'bg-orange-500/10' : 'bg-green-500/10',
    },
    {
      label: 'Git Projects',
      value: projectsWithUnpushed,
      icon: CloudUpload,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {stats.map(({ label, value, icon: Icon, color, bg }) => (
        <Card key={label}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={`rounded-lg p-2 ${bg}`}>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
              <div>
                <p className="text-lg font-semibold leading-none">{value}</p>
                <p className="text-xs text-muted-foreground mt-1">{label}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
