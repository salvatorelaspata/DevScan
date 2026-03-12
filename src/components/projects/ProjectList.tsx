'use client'

import { useState, useMemo } from 'react'
import { ProjectCard } from './ProjectCard'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import type { Project, ProjectType, GitStatus, PackageManager } from '@/types'

interface ProjectListProps {
  initialProjects: Project[]
}

type SortKey = 'name' | 'lastModified' | 'nodeModulesSize' | 'outdatedCount'

export function ProjectList({ initialProjects }: ProjectListProps) {
  const [projects, setProjects] = useState<Project[]>(initialProjects)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<ProjectType | 'all'>('all')
  const [filterGit, setFilterGit] = useState<GitStatus | 'all'>('all')
  const [filterPm, setFilterPm] = useState<PackageManager | 'all'>('all')
  const [sortBy, setSortBy] = useState<SortKey>('lastModified')

  // Allow parent to update projects via scan
  void setProjects

  const filtered = useMemo(() => {
    return projects
      .filter((p) => {
        if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.displayPath.toLowerCase().includes(search.toLowerCase())) return false
        if (filterType !== 'all' && p.type !== filterType) return false
        if (filterGit !== 'all') {
          const status = p.gitStatus ?? (p.hasGit ? 'clean' : 'no-git')
          if (status !== filterGit) return false
        }
        if (filterPm !== 'all' && p.packageManager !== filterPm) return false
        return true
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'name':
            return a.name.localeCompare(b.name)
          case 'lastModified':
            return new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime()
          case 'nodeModulesSize':
            return (b.nodeModulesSize ?? 0) - (a.nodeModulesSize ?? 0)
          case 'outdatedCount':
            return (b.outdatedCount ?? 0) - (a.outdatedCount ?? 0)
          default:
            return 0
        }
      })
  }, [projects, search, filterType, filterGit, filterPm, sortBy])

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Select value={filterType} onValueChange={(v) => setFilterType(v as ProjectType | 'all')}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="node">Node.js</SelectItem>
              <SelectItem value="python">Python</SelectItem>
              <SelectItem value="rust">Rust</SelectItem>
              <SelectItem value="java">Java</SelectItem>
              <SelectItem value="swift">Swift</SelectItem>
              <SelectItem value="unknown">Unknown</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterGit} onValueChange={(v) => setFilterGit(v as GitStatus | 'all')}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Git status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All git</SelectItem>
              <SelectItem value="clean">Clean</SelectItem>
              <SelectItem value="dirty">Dirty</SelectItem>
              <SelectItem value="no-git">No git</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterPm} onValueChange={(v) => setFilterPm(v as PackageManager | 'all')}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Package mgr" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All PMs</SelectItem>
              <SelectItem value="npm">npm</SelectItem>
              <SelectItem value="pnpm">pnpm</SelectItem>
              <SelectItem value="yarn">yarn</SelectItem>
              <SelectItem value="bun">bun</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lastModified">Last modified</SelectItem>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="nodeModulesSize">nm size</SelectItem>
              <SelectItem value="outdatedCount">Outdated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {filtered.length} of {projects.length} projects
      </p>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No projects match your filters</p>
          <p className="text-xs mt-1">Try running a scan or adjusting your filters</p>
        </div>
      )}
    </div>
  )
}
