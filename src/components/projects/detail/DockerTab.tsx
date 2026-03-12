'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Container, Play, Square, Hammer, List, FileText, Loader2 } from 'lucide-react'
import type { DockerInfo, ContainerStatus } from '@/types'

interface DockerTabProps {
  projectId: string
  dockerInfo: DockerInfo
}

type DockerAction = 'docker-up' | 'docker-down' | 'docker-build' | 'docker-ps' | 'docker-logs'

function StatusDot({ status }: { status: ContainerStatus }) {
  if (status === 'running') return <span className="h-2 w-2 rounded-full bg-green-400 shrink-0 inline-block" />
  if (status === 'exited') return <span className="h-2 w-2 rounded-full bg-yellow-400 shrink-0 inline-block" />
  return <span className="h-2 w-2 rounded-full bg-zinc-500 shrink-0 inline-block" />
}

function fileTypeBadgeClass(type: string): string {
  if (type === 'dockerfile') return 'bg-blue-500/20 text-blue-300 border-blue-500/30'
  if (type === 'compose') return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
  if (type === 'ignore') return 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30'
  return 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30'
}

export function DockerTab({ projectId, dockerInfo }: DockerTabProps) {
  const [running, setRunning] = useState<DockerAction | null>(null)
  const [log, setLog] = useState<string[]>([])
  const [currentAction, setCurrentAction] = useState<DockerAction | null>(null)

  const runAction = async (action: DockerAction) => {
    if (running) return
    setRunning(action)
    setCurrentAction(action)
    setLog([])

    const res = await fetch(`/api/project/${projectId}/actions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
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

  return (
    <div className="space-y-4">
      {/* Docker Files */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Container className="h-4 w-4" />
            Docker Files
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {dockerInfo.files.map((f) => (
              <span
                key={f.name}
                className={`inline-flex items-center rounded border px-2.5 py-1 text-xs font-mono font-medium ${fileTypeBadgeClass(f.type)}`}
              >
                {f.name}
              </span>
            ))}
          </div>
          {!dockerInfo.daemonAvailable && (
            <p className="text-xs text-muted-foreground mt-3">
              Docker daemon not available — container status unavailable
            </p>
          )}
        </CardContent>
      </Card>

      {/* Services */}
      {dockerInfo.services.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-sm">
                Services ({dockerInfo.services.length})
              </CardTitle>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!!running} onClick={() => runAction('docker-up')}>
                  {running === 'docker-up' ? <Loader2 className="animate-spin h-3 w-3" /> : <Play className="h-3 w-3" />}
                  Up -d
                </Button>
                <Button size="sm" variant="outline" disabled={!!running} onClick={() => runAction('docker-down')}>
                  {running === 'docker-down' ? <Loader2 className="animate-spin h-3 w-3" /> : <Square className="h-3 w-3" />}
                  Down
                </Button>
                <Button size="sm" variant="outline" disabled={!!running} onClick={() => runAction('docker-build')}>
                  {running === 'docker-build' ? <Loader2 className="animate-spin h-3 w-3" /> : <Hammer className="h-3 w-3" />}
                  Build
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Service</th>
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Image</th>
                    <th className="pb-2 pr-4 font-medium text-muted-foreground">Ports</th>
                    <th className="pb-2 font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dockerInfo.services.map((svc) => (
                    <tr key={svc.name} className="border-b border-border/50 last:border-0">
                      <td className="py-2 pr-4 font-mono font-medium">{svc.name}</td>
                      <td className="py-2 pr-4 font-mono text-muted-foreground text-xs">
                        {svc.image ?? '—'}
                      </td>
                      <td className="py-2 pr-4">
                        {svc.ports.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {svc.ports.map((p) => (
                              <Badge key={p} variant="outline" className="text-xs font-mono">{p}</Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                      <td className="py-2">
                        <div className="flex items-center gap-1.5">
                          <StatusDot status={svc.status} />
                          <span className="text-xs capitalize">{svc.status}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info/Logs actions (when no services — still show docker commands) */}
      {dockerInfo.services.length === 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Commands</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={!!running} onClick={() => runAction('docker-up')}>
                {running === 'docker-up' ? <Loader2 className="animate-spin h-3 w-3" /> : <Play className="h-3 w-3" />}
                Up -d
              </Button>
              <Button size="sm" variant="outline" disabled={!!running} onClick={() => runAction('docker-down')}>
                {running === 'docker-down' ? <Loader2 className="animate-spin h-3 w-3" /> : <Square className="h-3 w-3" />}
                Down
              </Button>
              <Button size="sm" variant="outline" disabled={!!running} onClick={() => runAction('docker-build')}>
                {running === 'docker-build' ? <Loader2 className="animate-spin h-3 w-3" /> : <Hammer className="h-3 w-3" />}
                Build
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Logs / PS */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">
              {currentAction ? `Output — ${currentAction}` : 'Output'}
            </CardTitle>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={!!running} onClick={() => runAction('docker-logs')}>
                {running === 'docker-logs' ? <Loader2 className="animate-spin h-3 w-3" /> : <FileText className="h-3 w-3" />}
                Logs
              </Button>
              <Button size="sm" variant="outline" disabled={!!running} onClick={() => runAction('docker-ps')}>
                {running === 'docker-ps' ? <Loader2 className="animate-spin h-3 w-3" /> : <List className="h-3 w-3" />}
                PS
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {log.length > 0 ? (
            <ScrollArea className="h-64 rounded border bg-black/30">
              <pre className="text-xs font-mono p-3 whitespace-pre-wrap">
                {log.join('\n')}
                {running && <span className="animate-pulse">▊</span>}
              </pre>
            </ScrollArea>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-6">
              Run a command to see output here
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
