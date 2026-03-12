import path from 'path'
import fs from 'fs'
import { execSync } from 'child_process'
import type { DepsAnalysis, DependencyInfo, VulnerabilitySummary } from '@/types'

// In-memory cache
const cache = new Map<string, { data: DepsAnalysis; ts: number }>()
const CACHE_TTL = 10 * 60 * 1000 // 10 minutes

async function checkOutdated(projectPath: string): Promise<DependencyInfo[]> {
  const pkgJsonPath = path.join(projectPath, 'package.json')
  if (!fs.existsSync(pkgJsonPath)) return []

  try {
    // Dynamic import to avoid issues with module resolution
    const ncuModule = await import('npm-check-updates')
    const run = ncuModule.run ?? ncuModule.default
    const upgraded = await run({
      packageFile: pkgJsonPath,
      jsonUpgraded: true,
      silent: true,
    })

    if (!upgraded || typeof upgraded !== 'object') return []

    let pkgJson: Record<string, Record<string, string>> = {}
    try {
      pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'))
    } catch {
      return []
    }

    const allDeps = {
      ...pkgJson.dependencies,
      ...pkgJson.devDependencies,
    }

    const devDepNames = new Set(Object.keys(pkgJson.devDependencies ?? {}))

    return Object.entries(upgraded as Record<string, string>).map(([name, latest]) => ({
      name,
      current: allDeps[name]?.replace(/^[\^~]/, '') ?? 'unknown',
      wanted: allDeps[name] ?? 'unknown',
      latest: latest.replace(/^[\^~]/, ''),
      type: devDepNames.has(name) ? 'devDependencies' : 'dependencies',
    }))
  } catch {
    return []
  }
}

function checkVulnerabilities(projectPath: string): VulnerabilitySummary {
  const empty: VulnerabilitySummary = { low: 0, moderate: 0, high: 0, critical: 0, total: 0 }

  try {
    const output = execSync('npm audit --json', {
      cwd: projectPath,
      encoding: 'utf8',
      timeout: 30000,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const data = JSON.parse(output)
    const meta = data?.metadata?.vulnerabilities
    if (meta) {
      return {
        low: meta.low ?? 0,
        moderate: meta.moderate ?? 0,
        high: meta.high ?? 0,
        critical: meta.critical ?? 0,
        total: meta.total ?? 0,
      }
    }
  } catch (err) {
    // npm audit exits with non-zero when vulnerabilities found — parse stderr/stdout
    if (err && typeof err === 'object' && 'stdout' in err) {
      try {
        const data = JSON.parse((err as { stdout: string }).stdout)
        const meta = data?.metadata?.vulnerabilities
        if (meta) {
          return {
            low: meta.low ?? 0,
            moderate: meta.moderate ?? 0,
            high: meta.high ?? 0,
            critical: meta.critical ?? 0,
            total: meta.total ?? 0,
          }
        }
      } catch {
        // ignore
      }
    }
  }

  return empty
}

export async function analyzeDeps(projectPath: string): Promise<DepsAnalysis> {
  const cached = cache.get(projectPath)
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached.data
  }

  try {
    const [outdated, vulnerabilities] = await Promise.all([
      checkOutdated(projectPath),
      Promise.resolve(checkVulnerabilities(projectPath)),
    ])

    const data: DepsAnalysis = { outdated, vulnerabilities, unused: [] }
    cache.set(projectPath, { data, ts: Date.now() })
    return data
  } catch (err) {
    const data: DepsAnalysis = {
      outdated: [],
      vulnerabilities: { low: 0, moderate: 0, high: 0, critical: 0, total: 0 },
      unused: [],
      error: String(err),
    }
    return data
  }
}

export function clearDepsCache(projectPath?: string): void {
  if (projectPath) {
    cache.delete(projectPath)
  } else {
    cache.clear()
  }
}
