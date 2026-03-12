'use client'

import { useState, useEffect } from 'react'
import { ProjectList } from '@/components/projects/ProjectList'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import Link from 'next/link'
import { RefreshCw } from 'lucide-react'
import type { Project } from '@/types'

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [lastScan, setLastScan] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/projects')
      .then((r) => r.json())
      .then((data: { projects: Project[]; lastScan: number }) => {
        setProjects(data.projects ?? [])
        setLastScan(data.lastScan ?? 0)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {loading
              ? 'Loading...'
              : lastScan > 0
                ? `Last scanned ${new Date(lastScan).toLocaleTimeString()}`
                : 'No scan data — run a scan from the dashboard'}
          </p>
        </div>
        {!loading && lastScan === 0 && (
          <Link href="/">
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
              Go to Dashboard to Scan
            </Button>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full" />
          ))}
        </div>
      ) : (
        <ProjectList initialProjects={projects} />
      )}
    </div>
  )
}
