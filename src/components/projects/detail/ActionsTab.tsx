'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Download, Trash2, Loader2, Terminal, Play } from 'lucide-react'
import type { PackageManager } from '@/types'

interface ActionsTabProps {
  projectId: string
  packageManager: PackageManager
  hasNodeModules: boolean
  scripts?: Record<string, string>
}

type Action = string

interface LogEntry {
  action: Action
  lines: string[]
  exitCode?: number
  timestamp: Date
}

export function ActionsTab({ projectId, packageManager, hasNodeModules, scripts }: ActionsTabProps) {
  const [running, setRunning] = useState<Action | null>(null)
  const [currentLog, setCurrentLog] = useState<string[]>([])
  const [history, setHistory] = useState<LogEntry[]>([])

  const runAction = async (action: Action, confirmMsg?: string) => {
    if (running) return

    if (confirmMsg && !window.confirm(confirmMsg)) return

    setRunning(action)
    setCurrentLog([])

    const lines: string[] = []
    let exitCode: number | undefined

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
      const rawLines = buffer.split('\n')
      buffer = rawLines.pop() ?? ''

      for (const line of rawLines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6)) as { type: string; line?: string; exitCode?: number }
            if (data.line) {
              lines.push(data.line)
              setCurrentLog([...lines])
            }
            if (data.type === 'complete') {
              exitCode = data.exitCode
              setRunning(null)
            }
          } catch {
            // ignore
          }
        }
      }
    }

    setHistory((prev) => [{ action, lines, exitCode, timestamp: new Date() }, ...prev])
    setRunning(null)
  }

  const scriptEntries = scripts ? Object.entries(scripts) : []

  return (
    <div className="space-y-4">
      {/* Package management */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Terminal className="h-4 w-4" />
            Package Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!!running}
              onClick={() => runAction('install', `Run ${packageManager} install?`)}
            >
              {running === 'install' ? <Loader2 className="animate-spin h-3 w-3" /> : <Download className="h-3 w-3" />}
              {packageManager} install
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!!running || !hasNodeModules}
              onClick={() => runAction('clean', 'Remove node_modules? This cannot be undone.')}
              className="text-destructive-foreground border-destructive/30 hover:bg-destructive/10"
            >
              {running === 'clean' ? <Loader2 className="animate-spin h-3 w-3" /> : <Trash2 className="h-3 w-3" />}
              Remove node_modules
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* npm scripts */}
      {scriptEntries.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Play className="h-4 w-4" />
              Scripts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {scriptEntries.map(([name]) => {
                const actionKey = `run-script:${name}`
                return (
                  <Button
                    key={name}
                    variant="outline"
                    size="sm"
                    disabled={!!running}
                    onClick={() => runAction(actionKey)}
                  >
                    {running === actionKey ? (
                      <Loader2 className="animate-spin h-3 w-3" />
                    ) : (
                      <Play className="h-3 w-3" />
                    )}
                    {name}
                  </Button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Live output */}
      {(running || currentLog.length > 0) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              {running && <Loader2 className="animate-spin h-3 w-3" />}
              Live Output
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64 rounded border bg-black/30">
              <pre className="text-xs font-mono p-3 whitespace-pre-wrap">
                {currentLog.join('\n')}
                {running && <span className="animate-pulse">▊</span>}
              </pre>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* History */}
      {history.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {history.map((entry, i) => (
              <div key={i} className="border border-border rounded-md">
                <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-muted/30">
                  <span className="text-xs font-medium font-mono">{entry.action}</span>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs ${entry.exitCode === 0 ? 'text-green-400' : 'text-red-400'}`}>
                      exit {entry.exitCode ?? '?'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {entry.timestamp.toLocaleTimeString()}
                    </span>
                  </div>
                </div>
                <ScrollArea className="h-24">
                  <pre className="text-xs font-mono p-3 whitespace-pre-wrap">
                    {entry.lines.join('\n')}
                  </pre>
                </ScrollArea>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
