'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GitBranch, GitCommit, Download, RefreshCw, Loader2, ArrowDown, ArrowUp, FileEdit, Tag } from 'lucide-react'
import type { GitInfo } from '@/types'

interface GitTabProps {
  projectId: string
  gitInfo: GitInfo
}

type GitAction = 'git-pull' | 'git-fetch'

export function GitTab({ projectId, gitInfo }: GitTabProps) {
  const [running, setRunning] = useState<GitAction | null>(null)
  const [log, setLog] = useState<string[]>([])

  const runAction = async (action: GitAction) => {
    if (running) return
    setRunning(action)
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
      {/* Branch Status */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <GitBranch className="h-4 w-4" />
              Branch Status
            </CardTitle>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!!running}
                onClick={() => runAction('git-fetch')}
              >
                {running === 'git-fetch' ? <Loader2 className="animate-spin h-3 w-3" /> : <RefreshCw className="h-3 w-3" />}
                Fetch
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!!running}
                onClick={() => runAction('git-pull')}
              >
                {running === 'git-pull' ? <Loader2 className="animate-spin h-3 w-3" /> : <Download className="h-3 w-3" />}
                Pull
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="font-mono gap-1">
              <GitBranch className="h-3 w-3" />
              {gitInfo.branch}
            </Badge>
            {gitInfo.remoteBranch && (
              <span className="text-xs text-muted-foreground">→ {gitInfo.remoteBranch}</span>
            )}
            {gitInfo.ahead > 0 && (
              <Badge variant="warning" className="gap-1">
                <ArrowUp className="h-3 w-3" />
                {gitInfo.ahead} ahead
              </Badge>
            )}
            {gitInfo.behind > 0 && (
              <Badge variant="warning" className="gap-1">
                <ArrowDown className="h-3 w-3" />
                {gitInfo.behind} behind
              </Badge>
            )}
            {gitInfo.isClean && (
              <Badge variant="success">clean</Badge>
            )}
          </div>

          {gitInfo.lastCommit && (
            <div className="text-xs space-y-1 border-t border-border pt-3">
              <p className="text-muted-foreground">Last commit</p>
              <div className="flex items-center gap-2">
                <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-xs">{gitInfo.lastCommit.hash}</span>
                <span className="truncate">{gitInfo.lastCommit.message}</span>
              </div>
              <p className="text-muted-foreground">
                {gitInfo.lastCommit.author} · {new Date(gitInfo.lastCommit.date).toLocaleDateString()}
              </p>
            </div>
          )}

          {gitInfo.remoteUrl && (
            <p className="text-xs text-muted-foreground font-mono truncate border-t border-border pt-3">
              {gitInfo.remoteUrl}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Working Tree with file lists */}
      {(gitInfo.modified > 0 || gitInfo.staged > 0 || gitInfo.untracked > 0) && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <FileEdit className="h-4 w-4" />
              Working Tree
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-3 flex-wrap">
              {gitInfo.staged > 0 && (
                <Badge variant="success" className="gap-1">
                  <GitCommit className="h-3 w-3" />
                  {gitInfo.staged} staged
                </Badge>
              )}
              {gitInfo.modified > 0 && (
                <Badge variant="warning" className="gap-1">
                  <FileEdit className="h-3 w-3" />
                  {gitInfo.modified} modified
                </Badge>
              )}
              {gitInfo.untracked > 0 && (
                <Badge variant="muted" className="gap-1">
                  {gitInfo.untracked} untracked
                </Badge>
              )}
              {gitInfo.stashCount > 0 && (
                <Badge variant="muted" className="gap-1">
                  {gitInfo.stashCount} stashed
                </Badge>
              )}
            </div>

            {gitInfo.stagedFiles.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">Staged</p>
                {gitInfo.stagedFiles.map((f) => (
                  <p key={f} className="text-xs font-mono text-green-400 pl-2">+ {f}</p>
                ))}
              </div>
            )}
            {gitInfo.modifiedFiles.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">Modified</p>
                {gitInfo.modifiedFiles.map((f) => (
                  <p key={f} className="text-xs font-mono text-yellow-400 pl-2">~ {f}</p>
                ))}
              </div>
            )}
            {gitInfo.untrackedFiles.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">Untracked</p>
                {gitInfo.untrackedFiles.slice(0, 10).map((f) => (
                  <p key={f} className="text-xs font-mono text-muted-foreground pl-2">? {f}</p>
                ))}
                {gitInfo.untrackedFiles.length > 10 && (
                  <p className="text-xs text-muted-foreground pl-2">...and {gitInfo.untrackedFiles.length - 10} more</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Local Branches */}
      {gitInfo.branches.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <GitBranch className="h-4 w-4" />
              Branches ({gitInfo.branches.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {gitInfo.branches.map((b) => (
                <Badge
                  key={b}
                  variant={b === gitInfo.branch ? 'default' : 'outline'}
                  className="font-mono text-xs"
                >
                  {b}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tags */}
      {gitInfo.tags.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Tag className="h-4 w-4" />
              Tags (recent)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {gitInfo.tags.map((t) => (
                <Badge key={t} variant="outline" className="font-mono text-xs">
                  {t}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Commits */}
      {gitInfo.recentCommits.length > 1 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <GitCommit className="h-4 w-4" />
              Recent Commits
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {gitInfo.recentCommits.map((commit) => (
                <div key={commit.hash} className="flex items-start gap-2 text-xs">
                  <span className="font-mono bg-muted px-1.5 py-0.5 rounded shrink-0">{commit.hash}</span>
                  <div className="min-w-0">
                    <p className="truncate">{commit.message}</p>
                    <p className="text-muted-foreground">
                      {commit.author} · {new Date(commit.date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Output */}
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
