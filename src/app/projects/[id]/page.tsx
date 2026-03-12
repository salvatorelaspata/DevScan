import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { OverviewTab } from '@/components/projects/detail/OverviewTab'
import { DepsTab } from '@/components/projects/detail/DepsTab'
import { GitTab } from '@/components/projects/detail/GitTab'
import { ActionsTab } from '@/components/projects/detail/ActionsTab'
import { DockerTab } from '@/components/projects/detail/DockerTab'
import { ArrowLeft, GitBranch, Package, Container } from 'lucide-react'
import { getCachedProjects } from '@/lib/scanner'
import { analyzeGit } from '@/lib/git-analyzer'
import { analyzeDeps } from '@/lib/deps-analyzer'
import { analyzeDocker } from '@/lib/docker-analyzer'
import { decodeProjectId } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { id } = await params

  const { projects } = getCachedProjects()
  const project = projects.find((p) => p.id === id)

  if (!project) {
    // Try to decode and get basic info if project not in cache
    let projectPath: string
    try {
      projectPath = decodeProjectId(id)
    } catch {
      notFound()
    }

    // Check if path is accessible
    const fs = await import('fs')
    if (!fs.existsSync(projectPath)) {
      notFound()
    }

    // Redirect to run scan first
    return (
      <div className="text-center py-16 space-y-4">
        <p className="text-muted-foreground">Project not in scan cache.</p>
        <Link href="/">
          <Button>Go to Dashboard to Run Scan</Button>
        </Link>
      </div>
    )
  }

  // Fetch git, deps, and docker info in parallel
  const [gitInfo, depsInfo, dockerInfo] = await Promise.all([
    project.hasGit ? analyzeGit(project.path) : Promise.resolve(null),
    project.type === 'node' ? analyzeDeps(project.path) : Promise.resolve(null),
    project.hasDocker ? analyzeDocker(project.path) : Promise.resolve(null),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/projects">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold truncate">{project.name}</h1>
            <Badge variant="outline" className="shrink-0">{project.type}</Badge>
            {project.packageVersion && (
              <Badge variant="outline" className="shrink-0 font-mono text-xs">v{project.packageVersion}</Badge>
            )}
          </div>
          {project.packageDescription ? (
            <p className="text-xs text-muted-foreground truncate">{project.packageDescription}</p>
          ) : (
            <p className="text-xs text-muted-foreground font-mono truncate">{project.displayPath}</p>
          )}
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          {depsInfo && (
            <TabsTrigger value="deps" className="gap-1.5">
              <Package className="h-3.5 w-3.5" />
              Dependencies
              {depsInfo.outdated.length > 0 && (
                <Badge variant="warning" className="text-xs px-1.5 py-0 h-4">
                  {depsInfo.outdated.length}
                </Badge>
              )}
            </TabsTrigger>
          )}
          {gitInfo && (
            <TabsTrigger value="git" className="gap-1.5">
              <GitBranch className="h-3.5 w-3.5" />
              Git
              {!gitInfo.isClean && (
                <Badge variant="warning" className="text-xs px-1.5 py-0 h-4">!</Badge>
              )}
            </TabsTrigger>
          )}
          {dockerInfo?.hasDocker && (
            <TabsTrigger value="docker" className="gap-1.5">
              <Container className="h-3.5 w-3.5" />
              Docker
            </TabsTrigger>
          )}
          <TabsTrigger value="actions">Actions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <OverviewTab project={project} />
        </TabsContent>

        {depsInfo && (
          <TabsContent value="deps" className="mt-4">
            <DepsTab projectId={id} deps={depsInfo} />
          </TabsContent>
        )}

        {gitInfo && (
          <TabsContent value="git" className="mt-4">
            <GitTab projectId={id} gitInfo={gitInfo} />
          </TabsContent>
        )}

        {dockerInfo?.hasDocker && (
          <TabsContent value="docker" className="mt-4">
            <DockerTab projectId={id} dockerInfo={dockerInfo} />
          </TabsContent>
        )}

        <TabsContent value="actions" className="mt-4">
          <ActionsTab
            projectId={id}
            packageManager={project.packageManager}
            hasNodeModules={project.hasNodeModules}
            scripts={project.scripts}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
