import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Monitor, FolderSearch } from 'lucide-react'
import type { SystemInfo } from '@/types'
import { formatBytes, stripHostPrefix } from '@/lib/utils'

interface SystemInfoCardProps {
  info: SystemInfo & { scanPaths?: string[] }
}

const runtimes: { key: keyof SystemInfo; label: string }[] = [
  { key: 'node', label: 'Node.js' },
  { key: 'npm', label: 'npm' },
  { key: 'pnpm', label: 'pnpm' },
  { key: 'yarn', label: 'yarn' },
  { key: 'git', label: 'Git' },
  { key: 'python3', label: 'Python 3' },
  { key: 'python', label: 'Python' },
  { key: 'rust', label: 'Rust' },
  { key: 'cargo', label: 'Cargo' },
  { key: 'java', label: 'Java' },
  { key: 'swift', label: 'Swift' },
  { key: 'docker', label: 'Docker' },
]

export function SystemInfoCard({ info }: SystemInfoCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Monitor className="h-4 w-4" />
          System Info
        </CardTitle>
        <p className="text-xs text-muted-foreground font-mono">
          {info.hostname} · {info.platform}/{info.arch} · {formatBytes(info.freeMemory)} free / {formatBytes(info.totalMemory)}
        </p>
      </CardHeader>
      <CardContent>
        {info.scanPaths && info.scanPaths.length > 0 && (
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-border">
            <FolderSearch className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="text-xs text-muted-foreground">Scan paths:</span>
            <div className="flex flex-wrap gap-1.5">
              {info.scanPaths.map((p) => (
                <code key={p} className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">
                  {stripHostPrefix(p)}
                </code>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {runtimes.map(({ key, label }) => {
            const value = info[key]
            if (typeof value !== 'string' && value !== null) return null
            return (
              <div key={key} className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">{label}</span>
                {value ? (
                  <Badge variant="success" className="font-mono text-xs">
                    {value.replace(/^(node |npm |git version |rustc |cargo |Python |java |swift-driver |Docker version )/i, '').split(' ')[0]}
                  </Badge>
                ) : (
                  <Badge variant="muted" className="text-xs">
                    not found
                  </Badge>
                )}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
