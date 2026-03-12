import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { FolderOpen, Package, Clock, GitBranch, HardDrive, Terminal } from 'lucide-react'
import type { Project } from '@/types'
import { formatBytes, formatRelativeTime } from '@/lib/utils'

interface OverviewTabProps {
  project: Project
}

const stackColors: Record<string, string> = {
  next: 'bg-black/50 text-white border-white/20',
  react: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  vue: 'bg-green-500/20 text-green-300 border-green-500/30',
  typescript: 'bg-blue-600/20 text-blue-300 border-blue-600/30',
  vite: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  svelte: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  angular: 'bg-red-500/20 text-red-300 border-red-500/30',
  astro: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  express: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
  fastify: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  hono: 'bg-orange-600/20 text-orange-300 border-orange-600/30',
  electron: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  expo: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
}

export function OverviewTab({ project }: OverviewTabProps) {
  const scripts = project.scripts ? Object.entries(project.scripts) : []

  return (
    <div className="space-y-4">
      {/* Header card with version and description */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <CardTitle className="text-sm">Project Details</CardTitle>
            {project.packageVersion && (
              <Badge variant="outline" className="font-mono text-xs shrink-0">
                v{project.packageVersion}
              </Badge>
            )}
          </div>
          {project.packageDescription && (
            <p className="text-sm text-muted-foreground">{project.packageDescription}</p>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3">
            <FolderOpen className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Path</p>
              <p className="text-sm font-mono break-all">{project.displayPath}</p>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3">
              <Package className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Type</p>
                <p className="text-sm capitalize">{project.type}</p>
              </div>
            </div>

            {project.packageManager !== 'unknown' && (
              <div className="flex items-center gap-3">
                <Package className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Package Manager</p>
                  <p className="text-sm font-mono">{project.packageManager}</p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Last Modified</p>
                <p className="text-sm">{formatRelativeTime(project.lastModified)}</p>
              </div>
            </div>

            {project.hasGit && (
              <div className="flex items-center gap-3">
                <GitBranch className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Git</p>
                  <p className="text-sm">{project.gitStatus ?? 'tracked'}</p>
                </div>
              </div>
            )}
          </div>

          {(project.totalDeps > 0 || project.totalDevDeps > 0) && (
            <>
              <Separator />
              <div className="flex items-center gap-3">
                <Package className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Dependencies</p>
                  <p className="text-sm">
                    <span className="font-medium">{project.totalDeps}</span>
                    <span className="text-muted-foreground"> prod</span>
                    {project.totalDevDeps > 0 && (
                      <>
                        {' · '}
                        <span className="font-medium">{project.totalDevDeps}</span>
                        <span className="text-muted-foreground"> dev</span>
                      </>
                    )}
                  </p>
                </div>
              </div>
            </>
          )}

          {project.hasNodeModules && (
            <>
              <Separator />
              <div className="flex items-center gap-3">
                <HardDrive className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">node_modules Size</p>
                  <p className="text-sm">{formatBytes(project.nodeModulesSize)}</p>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {project.stack.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Stack</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className={`inline-flex items-center rounded border px-2.5 py-1 text-sm font-medium ${stackColors[tech] ?? 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30'}`}
                >
                  {tech}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {scripts.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Terminal className="h-4 w-4" />
              Scripts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {scripts.map(([name, cmd]) => (
                <div key={name} className="flex items-center gap-3 text-sm">
                  <span className="font-mono font-medium text-foreground min-w-[80px]">{name}</span>
                  <span className="font-mono text-xs text-muted-foreground truncate">{cmd}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
