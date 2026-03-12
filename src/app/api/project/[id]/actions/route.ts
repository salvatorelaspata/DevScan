export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
import { simpleGit } from 'simple-git'
import { decodeProjectId } from '@/lib/utils'
import { createSSEResponse } from '@/lib/sse'
import { clearDepsCache } from '@/lib/deps-analyzer'
import type { ActionProgress, PackageManager } from '@/types'

function detectPackageManager(projectPath: string): PackageManager {
  if (fs.existsSync(path.join(projectPath, 'pnpm-lock.yaml'))) return 'pnpm'
  if (fs.existsSync(path.join(projectPath, 'yarn.lock'))) return 'yarn'
  if (fs.existsSync(path.join(projectPath, 'bun.lockb'))) return 'bun'
  if (fs.existsSync(path.join(projectPath, 'package-lock.json'))) return 'npm'
  return 'npm'
}

async function* runCommand(
  cmd: string,
  args: string[],
  cwd: string
): AsyncGenerator<ActionProgress> {
  yield { type: 'start' }

  const child = spawn(cmd, args, {
    cwd,
    env: { ...process.env, HOME: process.env.HOME ?? '/root' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  const outputLines: Promise<void>[] = []

  // We need to collect output and yield it
  // Use a queue approach with async iteration
  const queue: string[] = []
  let done = false
  let resolveWaiter: (() => void) | null = null

  const pushLine = (line: string) => {
    queue.push(line)
    if (resolveWaiter) {
      resolveWaiter()
      resolveWaiter = null
    }
  }

  child.stdout.on('data', (chunk: Buffer) => {
    const lines = chunk.toString().split('\n')
    lines.forEach((line) => line && pushLine(line))
  })

  child.stderr.on('data', (chunk: Buffer) => {
    const lines = chunk.toString().split('\n')
    lines.forEach((line) => line && pushLine(line))
  })

  child.on('close', () => {
    done = true
    if (resolveWaiter) {
      resolveWaiter()
      resolveWaiter = null
    }
  })

  void outputLines

  while (!done || queue.length > 0) {
    if (queue.length === 0 && !done) {
      await new Promise<void>((resolve) => {
        resolveWaiter = resolve
      })
    }
    while (queue.length > 0) {
      yield { type: 'output', line: queue.shift()! }
    }
  }

  const exitCode = await new Promise<number>((resolve) => {
    child.on('close', (code) => resolve(code ?? 0))
    if (done) resolve(0)
  })

  yield { type: 'complete', exitCode }
}

async function* executeAction(
  projectPath: string,
  action: string
): AsyncGenerator<ActionProgress> {
  const pm = detectPackageManager(projectPath)

  switch (action) {
    case 'install': {
      const cmd = pm === 'yarn' ? 'yarn' : pm === 'bun' ? 'bun' : pm === 'pnpm' ? 'pnpm' : 'npm'
      yield* runCommand(cmd, ['install'], projectPath)
      clearDepsCache(projectPath)
      break
    }
    case 'update-patch': {
      const ncuArgs = ['--target', 'patch', '-u']
      yield* runCommand('npx', ['npm-check-updates', ...ncuArgs], projectPath)
      yield { type: 'output', line: '--- Running install after update ---' }
      const cmd = pm === 'pnpm' ? 'pnpm' : pm === 'yarn' ? 'yarn' : 'npm'
      yield* runCommand(cmd, ['install'], projectPath)
      clearDepsCache(projectPath)
      break
    }
    case 'update-minor': {
      const ncuArgs = ['--target', 'minor', '-u']
      yield* runCommand('npx', ['npm-check-updates', ...ncuArgs], projectPath)
      yield { type: 'output', line: '--- Running install after update ---' }
      const cmd = pm === 'pnpm' ? 'pnpm' : pm === 'yarn' ? 'yarn' : 'npm'
      yield* runCommand(cmd, ['install'], projectPath)
      clearDepsCache(projectPath)
      break
    }
    case 'update-major': {
      const ncuArgs = ['--target', 'latest', '-u']
      yield* runCommand('npx', ['npm-check-updates', ...ncuArgs], projectPath)
      yield { type: 'output', line: '--- Running install after update ---' }
      const cmd = pm === 'pnpm' ? 'pnpm' : pm === 'yarn' ? 'yarn' : 'npm'
      yield* runCommand(cmd, ['install'], projectPath)
      clearDepsCache(projectPath)
      break
    }
    case 'clean': {
      yield { type: 'start' }
      const nmPath = path.join(projectPath, 'node_modules')
      yield { type: 'output', line: `Removing ${nmPath}...` }
      try {
        fs.rmSync(nmPath, { recursive: true, force: true })
        yield { type: 'output', line: 'node_modules removed successfully' }
        yield { type: 'complete', exitCode: 0 }
      } catch (err) {
        yield { type: 'error', line: String(err) }
        yield { type: 'complete', exitCode: 1 }
      }
      break
    }
    case 'git-pull': {
      yield { type: 'start' }
      try {
        const git = simpleGit(projectPath)
        const result = await git.pull()
        yield { type: 'output', line: `Pulled: ${result.summary.changes} changes, ${result.summary.insertions} insertions, ${result.summary.deletions} deletions` }
        yield { type: 'complete', exitCode: 0 }
      } catch (err) {
        yield { type: 'error', line: String(err) }
        yield { type: 'complete', exitCode: 1 }
      }
      break
    }
    case 'git-fetch': {
      yield { type: 'start' }
      try {
        const git = simpleGit(projectPath)
        await git.fetch(['--all', '--prune'])
        yield { type: 'output', line: 'Fetch completed successfully' }
        yield { type: 'complete', exitCode: 0 }
      } catch (err) {
        yield { type: 'error', line: String(err) }
        yield { type: 'complete', exitCode: 1 }
      }
      break
    }
    // Docker Compose actions
    case 'docker-up': {
      yield* runCommand('docker', ['compose', 'up', '-d'], projectPath)
      break
    }
    case 'docker-down': {
      yield* runCommand('docker', ['compose', 'down'], projectPath)
      break
    }
    case 'docker-build': {
      yield* runCommand('docker', ['compose', 'build'], projectPath)
      break
    }
    case 'docker-ps': {
      yield* runCommand('docker', ['compose', 'ps'], projectPath)
      break
    }
    case 'docker-logs': {
      yield* runCommand('docker', ['compose', 'logs', '--tail=100'], projectPath)
      break
    }
    default: {
      // run-script:<scriptName> — run a named npm script
      if (action.startsWith('run-script:')) {
        const scriptName = action.slice('run-script:'.length)
        const cmd = pm === 'yarn' ? 'yarn' : pm === 'bun' ? 'bun' : pm === 'pnpm' ? 'pnpm' : 'npm'
        // pnpm/yarn run scripts directly: pnpm dev; npm needs: npm run dev
        const args = (pm === 'npm' || pm === 'unknown') ? ['run', scriptName] : [scriptName]
        yield* runCommand(cmd, args, projectPath)
      } else {
        yield { type: 'error', line: `Unknown action: ${action}` }
        yield { type: 'complete', exitCode: 1 }
      }
    }
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const projectPath = decodeProjectId(id)
  const body = await request.json() as { action: string }
  const generator = executeAction(projectPath, body.action)
  return createSSEResponse(generator)
}
