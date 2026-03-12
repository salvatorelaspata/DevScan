import fs from 'fs'
import path from 'path'
import os from 'os'
import type { Project, ScanProgress } from '@/types'
import { isProjectRoot, detectProject } from './project-detector'

// File-based cache — shared across Next.js workers/processes
const CACHE_FILE = path.join(os.tmpdir(), 'devscan-projects.json')

export function getCachedProjects(): { projects: Project[]; lastScan: number } {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const raw = fs.readFileSync(CACHE_FILE, 'utf8')
      return JSON.parse(raw) as { projects: Project[]; lastScan: number }
    }
  } catch {
    // ignore parse/read errors
  }
  return { projects: [], lastScan: 0 }
}

export function setCachedProjects(projects: Project[]): void {
  const lastScan = Date.now()
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify({ projects, lastScan }), 'utf8')
  } catch {
    // ignore write errors
  }
}

function getExcludedDirs(): Set<string> {
  const excludeEnv = process.env.EXCLUDE_PATHS ?? 'node_modules,.git,dist,.next,build,target,.cache'
  return new Set(excludeEnv.split(',').map((d) => d.trim()))
}

function getScanPaths(): string[] {
  const scanEnv = process.env.SCAN_PATHS ?? '/Users'
  return scanEnv.split(',').map((p) => p.trim()).filter(Boolean)
}

async function* walkDirectory(
  dirPath: string,
  excludedDirs: Set<string>,
  depth: number,
  maxDepth: number
): AsyncGenerator<ScanProgress> {
  if (depth > maxDepth) return

  let entries: fs.Dirent[]
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true })
  } catch {
    // Permission denied or other error — skip silently
    return
  }

  // Check if this directory is a project root
  if (depth > 0 && isProjectRoot(dirPath)) {
    const project = detectProject(dirPath)
    if (project) {
      yield { type: 'project', project }
    }
    return // Don't recurse into project subdirectories
  }

  // Recurse into subdirectories
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    if (excludedDirs.has(entry.name)) continue
    if (entry.name.startsWith('.') && entry.name !== '.git') continue

    const subPath = path.join(dirPath, entry.name)
    yield* walkDirectory(subPath, excludedDirs, depth + 1, maxDepth)
  }
}

export async function* scan(): AsyncGenerator<ScanProgress> {
  const scanPaths = getScanPaths()
  const excludedDirs = getExcludedDirs()
  const maxDepth = parseInt(process.env.MAX_SCAN_DEPTH ?? '8', 10)
  const foundProjects: Project[] = []
  let directoriesScanned = 0

  yield { type: 'progress', message: `Starting scan of: ${scanPaths.join(', ')}`, scanned: 0 }

  for (const rootPath of scanPaths) {
    if (!fs.existsSync(rootPath)) {
      yield { type: 'progress', message: `Path not found: ${rootPath}, skipping...` }
      continue
    }

    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(rootPath, { withFileTypes: true })
    } catch {
      yield { type: 'progress', message: `Cannot read: ${rootPath}, skipping...` }
      continue
    }

    // Walk top-level directories (e.g., user home dirs) from scan root
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      if (excludedDirs.has(entry.name)) continue

      const userDir = path.join(rootPath, entry.name)
      directoriesScanned++

      if (directoriesScanned % 50 === 0) {
        yield { type: 'progress', message: `Scanning... (${directoriesScanned} dirs, ${foundProjects.length} projects)`, scanned: directoriesScanned }
      }

      for await (const event of walkDirectory(userDir, excludedDirs, 0, maxDepth)) {
        if (event.type === 'project' && event.project) {
          foundProjects.push(event.project)
          yield event
        }
        directoriesScanned++
        if (directoriesScanned % 50 === 0) {
          yield { type: 'progress', message: `Scanning... (${directoriesScanned} dirs, ${foundProjects.length} projects)`, scanned: directoriesScanned }
        }
      }
    }
  }

  setCachedProjects(foundProjects)

  yield {
    type: 'complete',
    total: foundProjects.length,
    scanned: directoriesScanned,
    message: `Scan complete: found ${foundProjects.length} projects in ${directoriesScanned} directories`,
  }
}
