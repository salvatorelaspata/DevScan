'use client'

import { useState } from 'react'
import { SystemInfoCard } from '@/components/dashboard/SystemInfoCard'
import { SummaryStats } from '@/components/dashboard/SummaryStats'
import { ScanButton } from '@/components/dashboard/ScanButton'
import { Skeleton } from '@/components/ui/skeleton'
import type { Project, SystemInfo } from '@/types'
import { useEffect } from 'react'

export default function DashboardPage() {
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [loadingSystemInfo, setLoadingSystemInfo] = useState(true)

  useEffect(() => {
    fetch('/api/system-info')
      .then((r) => r.json())
      .then((data: SystemInfo) => setSystemInfo(data))
      .catch(console.error)
      .finally(() => setLoadingSystemInfo(false))

    fetch('/api/projects')
      .then((r) => r.json())
      .then((data: { projects: Project[] }) => setProjects(data.projects ?? []))
      .catch(console.error)
  }, [])

  const handleScanComplete = (scannedProjects: Project[]) => {
    setProjects(scannedProjects)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Monitor your developer projects across the filesystem
        </p>
      </div>

      <SummaryStats projects={projects} />

      {loadingSystemInfo ? (
        <Skeleton className="h-32 w-full" />
      ) : systemInfo ? (
        <SystemInfoCard info={systemInfo} />
      ) : null}

      <div className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Scan
        </h2>
        <ScanButton onComplete={handleScanComplete} />
        {projects.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {projects.length} projects loaded from last scan.{' '}
            <a href="/projects" className="text-primary hover:underline">
              View all projects →
            </a>
          </p>
        )}
      </div>
    </div>
  )
}
