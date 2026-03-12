import { execSync } from 'child_process'
import os from 'os'
import type { SystemInfo } from '@/types'

function getVersion(cmd: string): string | null {
  try {
    const output = execSync(cmd, {
      encoding: 'utf8',
      timeout: 3000,
      shell: '/bin/sh',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return output.trim().split('\n')[0] ?? null
  } catch {
    return null
  }
}

// Cache system info for 60 seconds
let cachedInfo: SystemInfo | null = null
let cacheTime: number = 0
const INFO_TTL = 60_000

export function getSystemInfo(): SystemInfo {
  if (cachedInfo && Date.now() - cacheTime < INFO_TTL) {
    return cachedInfo
  }

  const info: SystemInfo = {
    node: getVersion('node --version'),
    npm: getVersion('npm --version'),
    pnpm: getVersion('pnpm --version'),
    yarn: getVersion('yarn --version'),
    python: getVersion('python --version 2>&1'),
    python3: getVersion('python3 --version'),
    git: getVersion('git --version'),
    rust: getVersion('rustc --version'),
    cargo: getVersion('cargo --version'),
    java: getVersion('java -version 2>&1 | head -1'),
    swift: getVersion('swift --version 2>&1 | head -1'),
    docker: getVersion('docker --version'),
    hostname: os.hostname(),
    platform: os.platform(),
    arch: os.arch(),
    totalMemory: os.totalmem(),
    freeMemory: os.freemem(),
  }

  cachedInfo = info
  cacheTime = Date.now()
  return info
}
