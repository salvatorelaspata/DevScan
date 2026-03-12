import fs from 'fs'
import path from 'path'
import { execSync } from 'child_process'
import type { Project, ProjectType, PackageManager } from '@/types'
import { encodeProjectId, stripHostPrefix } from './utils'

const PROJECT_ROOT_MARKERS = [
  'package.json',
  'Cargo.toml',
  'pyproject.toml',
  'requirements.txt',
  'setup.py',
  'pom.xml',
  'build.gradle',
  'build.gradle.kts',
  'Package.swift',
  'go.mod',
  'Pipfile',
]

export function isProjectRoot(dirPath: string): boolean {
  return PROJECT_ROOT_MARKERS.some((marker) =>
    fs.existsSync(path.join(dirPath, marker))
  )
}

function detectPackageManager(dirPath: string, pkgJson: Record<string, unknown> | null): PackageManager {
  if (pkgJson?.packageManager && typeof pkgJson.packageManager === 'string') {
    const pm = pkgJson.packageManager.split('@')[0] as PackageManager
    if (['npm', 'pnpm', 'yarn', 'bun'].includes(pm)) return pm
  }
  if (fs.existsSync(path.join(dirPath, 'pnpm-lock.yaml'))) return 'pnpm'
  if (fs.existsSync(path.join(dirPath, 'yarn.lock'))) return 'yarn'
  if (fs.existsSync(path.join(dirPath, 'bun.lockb'))) return 'bun'
  if (fs.existsSync(path.join(dirPath, 'package-lock.json'))) return 'npm'
  return 'unknown'
}

function detectStack(pkgJson: Record<string, unknown> | null): string[] {
  const stack: string[] = []
  if (!pkgJson) return stack

  const allDeps = {
    ...((pkgJson.dependencies as Record<string, string>) ?? {}),
    ...((pkgJson.devDependencies as Record<string, string>) ?? {}),
  }

  if ('typescript' in allDeps) stack.push('typescript')
  if ('next' in allDeps) stack.push('next')
  if ('react' in allDeps && !('next' in allDeps)) stack.push('react')
  if ('vue' in allDeps) stack.push('vue')
  if ('svelte' in allDeps) stack.push('svelte')
  if ('@angular/core' in allDeps) stack.push('angular')
  if ('vite' in allDeps) stack.push('vite')
  if ('astro' in allDeps) stack.push('astro')
  if ('express' in allDeps) stack.push('express')
  if ('fastify' in allDeps) stack.push('fastify')
  if ('hono' in allDeps) stack.push('hono')
  if ('electron' in allDeps) stack.push('electron')
  if ('expo' in allDeps) stack.push('expo')

  return stack
}

function getNodeModulesSize(dirPath: string): number {
  const nmPath = path.join(dirPath, 'node_modules')
  if (!fs.existsSync(nmPath)) return 0
  try {
    // Use -sk (kilobytes) which works on both macOS BSD du and Linux GNU du.
    // macOS does NOT support -b (bytes), so -sb would silently return 0.
    const output = execSync(`du -sk "${nmPath}" 2>/dev/null`, {
      encoding: 'utf8',
      timeout: 10000,
    })
    const match = output.match(/^(\d+)/)
    return match ? parseInt(match[1], 10) * 1024 : 0  // KB → bytes
  } catch {
    return 0
  }
}

function getLastModified(dirPath: string): string {
  try {
    const stat = fs.statSync(dirPath)
    return stat.mtime.toISOString()
  } catch {
    return new Date().toISOString()
  }
}

const DOCKER_FILES = [
  'Dockerfile',
  'Dockerfile.dev',
  'Dockerfile.prod',
  'docker-compose.yml',
  'docker-compose.yaml',
  'docker-compose.dev.yml',
  'docker-compose.prod.yml',
  'docker-compose.override.yml',
  '.dockerignore',
]

function detectDocker(dirPath: string): boolean {
  return DOCKER_FILES.some((f) => fs.existsSync(path.join(dirPath, f)))
}

export function detectProject(dirPath: string): Project | null {
  try {
    let type: ProjectType = 'unknown'
    let pkgJson: Record<string, unknown> | null = null

    // Node.js project
    const pkgJsonPath = path.join(dirPath, 'package.json')
    if (fs.existsSync(pkgJsonPath)) {
      type = 'node'
      try {
        pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'))
      } catch {
        // ignore parse errors
      }
    }

    // TODO: Phase 2 - Python project detection
    // Detect requirements.txt, pyproject.toml, setup.cfg, Pipfile
    // type = 'python'

    // TODO: Phase 2 - Rust project detection
    // Detect Cargo.toml, parse with toml parser
    // type = 'rust'

    // TODO: Phase 2 - Java/Kotlin project detection
    // Detect pom.xml (Maven) or build.gradle / build.gradle.kts (Gradle)
    // type = 'java'

    // TODO: Phase 2 - Swift project detection
    // Detect Package.swift
    // type = 'swift'

    const hasGit = fs.existsSync(path.join(dirPath, '.git'))
    const hasNodeModules = fs.existsSync(path.join(dirPath, 'node_modules'))
    const nodeModulesSize = hasNodeModules ? getNodeModulesSize(dirPath) : 0
    const packageManager = detectPackageManager(dirPath, pkgJson)
    const stack = type === 'node' ? detectStack(pkgJson) : []
    const name = path.basename(dirPath)
    const displayPath = stripHostPrefix(dirPath)
    const lastModified = getLastModified(dirPath)
    const hasDocker = detectDocker(dirPath)

    // Extract metadata from package.json
    const packageVersion = typeof pkgJson?.version === 'string' ? pkgJson.version : undefined
    const packageDescription = typeof pkgJson?.description === 'string' ? pkgJson.description : undefined
    const scripts = pkgJson?.scripts && typeof pkgJson.scripts === 'object'
      ? (pkgJson.scripts as Record<string, string>)
      : undefined
    const totalDeps = Object.keys((pkgJson?.dependencies as Record<string, string> | undefined) ?? {}).length
    const totalDevDeps = Object.keys((pkgJson?.devDependencies as Record<string, string> | undefined) ?? {}).length

    return {
      id: encodeProjectId(dirPath),
      name,
      path: dirPath,
      displayPath,
      type,
      stack,
      hasGit,
      hasNodeModules,
      nodeModulesSize,
      packageManager,
      lastModified,
      hasDocker,
      packageVersion,
      packageDescription,
      scripts,
      totalDeps,
      totalDevDeps,
    }
  } catch {
    return null
  }
}
