import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { GitStatusBadge } from './GitStatusBadge'
import { DepsStatusBadge } from './DepsStatusBadge'
import { HardDrive, Container } from 'lucide-react'
import type { Project } from '@/types'
import { formatBytes, formatRelativeTime } from '@/lib/utils'

interface ProjectCardProps {
  project: Project
}

const stackColors: Record<string, string> = {
  next: 'bg-black/50 text-white border-white/20',
  react: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  vue: 'bg-green-500/20 text-green-300 border-green-500/30',
  svelte: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  angular: 'bg-red-500/20 text-red-300 border-red-500/30',
  vite: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  typescript: 'bg-blue-600/20 text-blue-300 border-blue-600/30',
  express: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
  astro: 'bg-orange-600/20 text-orange-300 border-orange-600/30',
  expo: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  electron: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  fastify: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  hono: 'bg-orange-600/20 text-orange-300 border-orange-600/30',
}

export function ProjectCard({ project }: ProjectCardProps) {
  const gitStatus = project.gitStatus ?? (project.hasGit ? 'clean' : 'no-git')

  const depFooter = [
    project.totalDeps > 0 ? `${project.totalDeps} deps` : null,
    project.totalDevDeps > 0 ? `${project.totalDevDeps} dev` : null,
    project.hasNodeModules && project.nodeModulesSize > 0 ? formatBytes(project.nodeModulesSize) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Link href={`/projects/${project.id}`} className="block group">
      <Card className="hover:border-border/80 transition-colors h-full">
        <CardContent className="p-4 flex flex-col gap-2.5 h-full">
          {/* Name + badges */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-semibold text-sm truncate">{project.name}</h3>
                {project.type !== 'unknown' && (
                  <Badge variant="outline" className="text-xs shrink-0">{project.type}</Badge>
                )}
                {project.packageVersion && (
                  <Badge variant="outline" className="text-xs font-mono shrink-0">
                    v{project.packageVersion}
                  </Badge>
                )}
              </div>
            </div>
            <span className="text-xs text-muted-foreground shrink-0 pt-0.5">
              {formatRelativeTime(project.lastModified)}
            </span>
          </div>

          {/* Description */}
          {project.packageDescription && (
            <p className="text-xs text-muted-foreground truncate leading-relaxed">
              {project.packageDescription}
            </p>
          )}

          {/* Path */}
          <p className="text-xs text-muted-foreground font-mono truncate">
            {project.displayPath}
          </p>

          {/* Stack */}
          {project.stack.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {project.stack.slice(0, 4).map((tech) => (
                <span
                  key={tech}
                  className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-medium ${stackColors[tech] ?? 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30'}`}
                >
                  {tech}
                </span>
              ))}
              {project.stack.length > 4 && (
                <span className="text-xs text-muted-foreground">+{project.stack.length - 4}</span>
              )}
            </div>
          )}

          {/* Status badges */}
          <div className="flex flex-wrap items-center gap-1.5 mt-auto">
            <GitStatusBadge status={gitStatus} />
            <DepsStatusBadge outdatedCount={project.outdatedCount ?? 0} />
            {project.packageManager !== 'unknown' && (
              <Badge variant="outline" className="text-xs">{project.packageManager}</Badge>
            )}
            {project.hasDocker && (
              <Badge variant="outline" className="text-xs gap-1">
                <Container className="h-3 w-3" />
                docker
              </Badge>
            )}
          </div>

          {/* Dep counts + nm size */}
          {depFooter && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <HardDrive className="h-3 w-3 shrink-0" />
              <span>{depFooter}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
