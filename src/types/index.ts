export type ProjectType = 'node' | 'python' | 'rust' | 'java' | 'swift' | 'unknown'
export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun' | 'unknown'
export type GitStatus = 'clean' | 'dirty' | 'no-git'

export interface Project {
  id: string
  name: string
  path: string
  displayPath: string
  type: ProjectType
  stack: string[]
  hasGit: boolean
  hasNodeModules: boolean
  nodeModulesSize: number
  packageManager: PackageManager
  lastModified: string
  gitStatus?: GitStatus
  outdatedCount?: number
  // Extended metadata
  packageVersion?: string
  packageDescription?: string
  scripts?: Record<string, string>
  totalDeps: number
  totalDevDeps: number
  hasDocker: boolean
}

export interface CommitEntry {
  hash: string
  message: string
  author: string
  date: string
}

export interface GitInfo {
  branch: string
  remoteBranch: string | null
  ahead: number
  behind: number
  modified: number
  staged: number
  untracked: number
  lastCommit: CommitEntry | null
  stashCount: number
  remoteUrl: string | null
  isClean: boolean
  // Extended
  recentCommits: CommitEntry[]
  branches: string[]
  tags: string[]
  modifiedFiles: string[]
  stagedFiles: string[]
  untrackedFiles: string[]
}

export interface DependencyInfo {
  name: string
  current: string
  wanted: string
  latest: string
  type: 'dependencies' | 'devDependencies'
}

export interface VulnerabilitySummary {
  low: number
  moderate: number
  high: number
  critical: number
  total: number
}

export interface DepsAnalysis {
  outdated: DependencyInfo[]
  vulnerabilities: VulnerabilitySummary
  unused: string[]
  error?: string
  totalDeps?: number
  totalDevDeps?: number
}

export interface SystemInfo {
  node: string | null
  npm: string | null
  pnpm: string | null
  yarn: string | null
  python: string | null
  python3: string | null
  git: string | null
  rust: string | null
  cargo: string | null
  java: string | null
  swift: string | null
  docker: string | null
  hostname: string
  platform: string
  arch: string
  totalMemory: number
  freeMemory: number
}

export interface ScanProgress {
  type: 'progress' | 'project' | 'complete' | 'error' | 'ping'
  message?: string
  project?: Project
  total?: number
  scanned?: number
}

export interface ActionProgress {
  type: 'start' | 'output' | 'error' | 'complete'
  line?: string
  exitCode?: number
}

export interface ScanStats {
  totalProjects: number
  totalNodeModulesSize: number
  projectsWithOutdatedDeps: number
  projectsWithUncommittedChanges: number
  projectsWithUnpushedCommits: number
}

// Docker types
export type DockerFileType = 'dockerfile' | 'compose' | 'ignore' | 'env'
export type ContainerStatus = 'running' | 'exited' | 'not-created'

export interface DockerFile {
  name: string
  type: DockerFileType
}

export interface DockerService {
  name: string
  image?: string
  ports: string[]
  volumes: string[]
  status: ContainerStatus
  containerId?: string
  containerName?: string
}

export interface DockerInfo {
  hasDocker: boolean
  files: DockerFile[]
  services: DockerService[]
  composeProjectName: string
  daemonAvailable: boolean
}
