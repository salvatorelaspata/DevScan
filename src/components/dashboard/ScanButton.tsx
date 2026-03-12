'use client'

import { useState } from 'react'
import { RefreshCw, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { Project, ScanProgress } from '@/types'

interface ScanButtonProps {
  onComplete: (projects: Project[]) => void
}

export function ScanButton({ onComplete }: ScanButtonProps) {
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState<ScanProgress | null>(null)
  const [projectCount, setProjectCount] = useState(0)

  const startScan = () => {
    setScanning(true)
    setProjectCount(0)
    setProgress(null)

    const projects: Project[] = []
    const es = new EventSource('/api/scan')

    es.onmessage = (event) => {
      try {
        const data: ScanProgress = JSON.parse(event.data as string)
        setProgress(data)

        if (data.type === 'project' && data.project) {
          projects.push(data.project)
          setProjectCount(projects.length)
        }

        if (data.type === 'complete') {
          es.close()
          setScanning(false)
          onComplete(projects)
        }
      } catch {
        // ignore parse errors
      }
    }

    es.onerror = () => {
      es.close()
      setScanning(false)
    }
  }

  return (
    <div className="space-y-3">
      <Button onClick={startScan} disabled={scanning} size="lg">
        {scanning ? (
          <>
            <Loader2 className="animate-spin" />
            Scanning...
          </>
        ) : (
          <>
            <RefreshCw />
            Run Scan
          </>
        )}
      </Button>

      {(scanning || progress) && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span className="font-mono truncate max-w-[70%]">{progress?.message ?? 'Initializing...'}</span>
            <span className="text-foreground font-medium">{projectCount} projects found</span>
          </div>
          {scanning && <Progress className="h-1.5" />}
        </div>
      )}
    </div>
  )
}
