import fs from 'fs'
import path from 'path'
import http from 'http'
import type { DockerInfo, DockerFile, DockerService, DockerFileType, ContainerStatus } from '@/types'

// Docker compose file names to detect
const COMPOSE_FILE_NAMES = [
  'docker-compose.yml',
  'docker-compose.yaml',
  'docker-compose.dev.yml',
  'docker-compose.prod.yml',
  'docker-compose.override.yml',
]

const DOCKERFILE_NAMES = [
  'Dockerfile',
  'Dockerfile.dev',
  'Dockerfile.prod',
  'Dockerfile.test',
]

function classifyDockerFile(name: string): DockerFileType {
  const lower = name.toLowerCase()
  if (lower.startsWith('dockerfile')) return 'dockerfile'
  if (lower.includes('compose')) return 'compose'
  if (lower === '.dockerignore') return 'ignore'
  if (lower.startsWith('.env')) return 'env'
  return 'dockerfile'
}

function detectDockerFiles(dirPath: string): DockerFile[] {
  const found: DockerFile[] = []
  const candidates = [...DOCKERFILE_NAMES, ...COMPOSE_FILE_NAMES, '.dockerignore']

  for (const name of candidates) {
    if (fs.existsSync(path.join(dirPath, name))) {
      found.push({ name, type: classifyDockerFile(name) })
    }
  }
  return found
}

// Parse docker-compose.yml services using js-yaml
function parseComposeServices(
  dirPath: string,
  files: DockerFile[]
): Omit<DockerService, 'status' | 'containerId' | 'containerName'>[] {
  const composeFile = files.find((f) => f.type === 'compose')
  if (!composeFile) return []

  const composePath = path.join(dirPath, composeFile.name)
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const yaml = require('js-yaml') as { load: (content: string) => unknown }
    const content = fs.readFileSync(composePath, 'utf8')
    const doc = yaml.load(content) as Record<string, unknown>

    const services = doc?.services as Record<string, unknown> | undefined
    if (!services) return []

    return Object.entries(services).map(([name, svcRaw]) => {
      const svc = svcRaw as Record<string, unknown> | null | undefined
      const image = typeof svc?.image === 'string' ? svc.image : undefined
      const build = svc?.build ? (typeof svc.build === 'string' ? svc.build : '.') : undefined

      const ports: string[] = []
      if (Array.isArray(svc?.ports)) {
        for (const p of svc.ports) {
          if (typeof p === 'string' || typeof p === 'number') ports.push(String(p))
          else if (typeof p === 'object' && p !== null) {
            const po = p as Record<string, unknown>
            if (po.published && po.target) ports.push(`${po.published}:${po.target}`)
          }
        }
      }

      const volumes: string[] = []
      if (Array.isArray(svc?.volumes)) {
        for (const v of svc.volumes) {
          if (typeof v === 'string') volumes.push(v)
          else if (typeof v === 'object' && v !== null) {
            const vo = v as Record<string, unknown>
            if (vo.source && vo.target) volumes.push(`${vo.source}:${vo.target}`)
          }
        }
      }

      return {
        name,
        image: image ?? (build ? `<build: ${build}>` : undefined),
        ports,
        volumes,
      }
    })
  } catch {
    return []
  }
}

// Query Docker daemon via Unix socket
function dockerApiRequest(socketPath: string, urlPath: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        socketPath,
        path: urlPath,
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = ''
        res.on('data', (chunk: Buffer) => { data += chunk.toString() })
        res.on('end', () => {
          try {
            resolve(JSON.parse(data))
          } catch {
            resolve(null)
          }
        })
      }
    )
    req.on('error', reject)
    req.setTimeout(3000, () => {
      req.destroy()
      reject(new Error('timeout'))
    })
    req.end()
  })
}

async function getContainerStatuses(
  services: Omit<DockerService, 'status' | 'containerId' | 'containerName'>[],
  projectName: string
): Promise<Map<string, { status: ContainerStatus; containerId: string; containerName: string }>> {
  const result = new Map<string, { status: ContainerStatus; containerId: string; containerName: string }>()
  const DOCKER_SOCKET = '/var/run/docker.sock'

  if (!fs.existsSync(DOCKER_SOCKET)) return result

  try {
    const encodedFilters = encodeURIComponent(
      JSON.stringify({ label: [`com.docker.compose.project=${projectName}`] })
    )
    const containers = await dockerApiRequest(
      DOCKER_SOCKET,
      `/containers/json?all=true&filters=${encodedFilters}`
    ) as Array<{
      Id: string
      Names: string[]
      State: string
      Labels: Record<string, string>
    }> | null

    if (!Array.isArray(containers)) return result

    for (const container of containers) {
      const serviceName = container.Labels?.['com.docker.compose.service']
      if (!serviceName) continue

      const state = container.State?.toLowerCase()
      let status: ContainerStatus = 'not-created'
      if (state === 'running') status = 'running'
      else if (state === 'exited' || state === 'stopped') status = 'exited'

      result.set(serviceName, {
        status,
        containerId: container.Id.slice(0, 12),
        containerName: (container.Names[0] ?? '').replace(/^\//, ''),
      })
    }
  } catch {
    // Docker daemon unavailable or query failed
  }

  return result
}

export async function analyzeDocker(projectPath: string): Promise<DockerInfo> {
  const files = detectDockerFiles(projectPath)

  if (files.length === 0) {
    return {
      hasDocker: false,
      files: [],
      services: [],
      composeProjectName: '',
      daemonAvailable: false,
    }
  }

  const composeProjectName = path.basename(projectPath).toLowerCase().replace(/[^a-z0-9]/g, '')
  const parsedServices = parseComposeServices(projectPath, files)

  // Check daemon availability
  const daemonAvailable = fs.existsSync('/var/run/docker.sock')

  // Get container statuses
  const statusMap = daemonAvailable
    ? await getContainerStatuses(parsedServices, composeProjectName)
    : new Map()

  const services: DockerService[] = parsedServices.map((svc) => {
    const containerInfo = statusMap.get(svc.name)
    return {
      ...svc,
      status: containerInfo?.status ?? 'not-created',
      containerId: containerInfo?.containerId,
      containerName: containerInfo?.containerName,
    }
  })

  return {
    hasDocker: true,
    files,
    services,
    composeProjectName,
    daemonAvailable,
  }
}
