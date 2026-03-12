'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AlertTriangle, ArrowUpCircle, RefreshCw, Loader2 } from 'lucide-react'
import type { DepsAnalysis } from '@/types'

interface DepsTabProps {
  projectId: string
  deps: DepsAnalysis
}

type UpdateScope = 'update-patch' | 'update-minor' | 'update-major'

export function DepsTab({ projectId, deps }: DepsTabProps) {
  const [running, setRunning] = useState<UpdateScope | null>(null)
  const [log, setLog] = useState<string[]>([])

  const runUpdate = async (scope: UpdateScope) => {
    if (running) return
    const confirmed = window.confirm(
      `Run ${scope} for this project? This will modify package.json and run install.`
    )
    if (!confirmed) return

    setRunning(scope)
    setLog([])

    const res = await fetch(`/api/project/${projectId}/actions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: scope }),
    })

    if (!res.body) {
      setRunning(null)
      return
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6)) as { type: string; line?: string }
            if (data.line) setLog((prev) => [...prev, data.line!])
            if (data.type === 'complete') setRunning(null)
          } catch {
            // ignore
          }
        }
      }
    }

    setRunning(null)
  }

  const { low, moderate, high, critical } = deps.vulnerabilities
  const totalVulns = low + moderate + high + critical

  return (
    <div className="space-y-4">
      {totalVulns > 0 && (
        <Card className="border-red-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-red-400">
              <AlertTriangle className="h-4 w-4" />
              Vulnerabilities
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              {critical > 0 && <Badge variant="error">Critical: {critical}</Badge>}
              {high > 0 && <Badge variant="error">High: {high}</Badge>}
              {moderate > 0 && <Badge variant="warning">Moderate: {moderate}</Badge>}
              {low > 0 && <Badge variant="muted">Low: {low}</Badge>}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <ArrowUpCircle className="h-4 w-4" />
              Outdated Dependencies ({deps.outdated.length})
            </CardTitle>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!!running || deps.outdated.length === 0}
                onClick={() => runUpdate('update-patch')}
              >
                {running === 'update-patch' ? <Loader2 className="animate-spin h-3 w-3" /> : <RefreshCw className="h-3 w-3" />}
                Patch
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!!running || deps.outdated.length === 0}
                onClick={() => runUpdate('update-minor')}
              >
                {running === 'update-minor' ? <Loader2 className="animate-spin h-3 w-3" /> : <RefreshCw className="h-3 w-3" />}
                Minor
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={!!running || deps.outdated.length === 0}
                onClick={() => runUpdate('update-major')}
              >
                {running === 'update-major' ? <Loader2 className="animate-spin h-3 w-3" /> : <RefreshCw className="h-3 w-3" />}
                Major
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {deps.outdated.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">All dependencies are up to date</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Package</th>
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Current</th>
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Latest</th>
                    <th className="pb-2 font-medium text-muted-foreground">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {deps.outdated.map((dep) => (
                    <tr key={dep.name} className="border-b border-border/50 last:border-0">
                      <td className="py-2 pr-4 font-mono">{dep.name}</td>
                      <td className="py-2 pr-4 font-mono text-muted-foreground">{dep.current}</td>
                      <td className="py-2 pr-4 font-mono text-green-400">{dep.latest}</td>
                      <td className="py-2">
                        <Badge variant={dep.type === 'devDependencies' ? 'muted' : 'outline'} className="text-xs">
                          {dep.type === 'devDependencies' ? 'dev' : 'prod'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {log.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Output</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs font-mono bg-black/30 rounded p-3 overflow-x-auto max-h-64 overflow-y-auto">
              {log.join('\n')}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
