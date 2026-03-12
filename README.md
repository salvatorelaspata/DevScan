# DevScan

A full-stack web application that scans a developer's filesystem to discover, monitor, and manage all software projects. It provides real-time insights on git status, outdated dependencies, vulnerabilities, and Docker configurations — all accessible from a single dashboard.

Built with **Next.js 15**, **TypeScript**, and **Docker Compose**.

## Features

- **Filesystem Scanning** — Recursively discovers projects by detecting `package.json`, `Cargo.toml`, `pyproject.toml`, and other marker files. Progress streamed in real-time via Server-Sent Events (SSE).
- **Git Analysis** — Branch info, ahead/behind counts, modified/staged/untracked files, last commit, stash count, remote URL.
- **Dependency Analysis** — Detects outdated packages via `npm-check-updates` and runs `npm audit` for vulnerability reports.
- **Docker Analysis** — Detects Dockerfiles and Compose configurations, parses services/ports/volumes, queries container statuses.
- **Remote Actions** — Execute `npm install`, `npm update` (patch/minor/major), `git pull`, `git fetch`, `docker compose up/down` directly from the UI with live output streaming.
- **System Info** — Detects installed versions of Node.js, npm, pnpm, yarn, Python, Git, Rust, Java, Swift, Docker.
- **Dark mode** by default, responsive layout, skeleton loading states, toast notifications.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5.8 |
| UI | shadcn/ui, Tailwind CSS v4, Radix UI, Lucide icons |
| Git | `simple-git` |
| Deps | `npm-check-updates` |
| Docker parsing | `js-yaml` |
| Runtime | Node.js 22 (Alpine) |
| Package Manager | pnpm |
| Containerization | Docker Compose |

## Project Structure

```
DevScan/
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Dashboard
│   │   ├── layout.tsx                  # Root layout + navbar
│   │   ├── projects/
│   │   │   ├── page.tsx                # Projects list (filterable/sortable)
│   │   │   └── [id]/page.tsx           # Project detail (5 tabs)
│   │   └── api/
│   │       ├── scan/route.ts           # SSE filesystem scan
│   │       ├── projects/route.ts       # Cached projects list
│   │       ├── system-info/route.ts    # Installed tool versions
│   │       └── project/[id]/
│   │           ├── git/route.ts        # Git status
│   │           ├── deps/route.ts       # Dependency analysis
│   │           ├── docker/route.ts     # Docker analysis
│   │           └── actions/route.ts    # Execute commands (SSE)
│   ├── lib/
│   │   ├── scanner.ts                  # Recursive filesystem walker
│   │   ├── project-detector.ts         # Project type detection
│   │   ├── git-analyzer.ts             # simple-git wrapper
│   │   ├── deps-analyzer.ts            # npm-check-updates + audit
│   │   ├── docker-analyzer.ts          # Compose parsing + container status
│   │   ├── system-info.ts              # Runtime version detection
│   │   ├── sse.ts                      # SSE response helper
│   │   └── utils.ts                    # Utility functions
│   ├── components/
│   │   ├── dashboard/                  # ScanButton, SummaryStats, SystemInfoCard
│   │   ├── projects/                   # ProjectCard, ProjectList, badges
│   │   ├── projects/detail/            # OverviewTab, DepsTab, GitTab, DockerTab, ActionsTab
│   │   └── ui/                         # shadcn components
│   └── types/
│       └── index.ts                    # TypeScript interfaces
├── docker-compose.yml
├── Dockerfile
├── next.config.ts
└── package.json
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 22+
- [pnpm](https://pnpm.io/)
- [Docker](https://www.docker.com/) (optional, for containerized usage)

### Local Development

```bash
# Install dependencies
pnpm install

# Configure environment
cp .env.example .env.local
# Edit .env.local to set SCAN_PATHS to directories you want to scan

# Start dev server (with Turbopack)
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Docker Compose

```bash
docker-compose up --build
```

The container mounts `/Users` and `/home` from the host filesystem so DevScan can discover and analyze projects. The Docker socket is also mounted (read-only) for container status queries.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `SCAN_PATHS` | `/host/Users,/host/home` | Comma-separated root paths to scan |
| `EXCLUDE_PATHS` | `node_modules,.git,dist,.next,build,target,.cache` | Directories to skip |
| `MAX_SCAN_DEPTH` | `8` | Maximum recursion depth |

## Pages

### Dashboard (`/`)
System info card, summary stats (total projects, `node_modules` size, outdated deps count, uncommitted changes, unpushed commits), and a "Run Scan" button with progress indicator.

### Projects List (`/projects`)
Grid view of all discovered projects. Filter by type, stack, git status, dependency status, or package manager. Sort by name, last modified, `node_modules` size, or outdated count.

### Project Detail (`/projects/[id]`)
Five tabs:
- **Overview** — Metadata, stack info, paths, last modified
- **Dependencies** — Outdated packages table with current/wanted/latest versions, vulnerability summary, bulk update buttons
- **Git** — Branch info, ahead/behind, modified files list, recent commits, action buttons (pull, fetch)
- **Docker** — Detected services, ports, volumes, container statuses
- **Actions** — Execute commands with real-time output log

## Supported Project Types

| Type | Status | Detection |
|------|--------|-----------|
| Node.js | ✅ Fully supported | `package.json` |
| Python | 🔲 Phase 2 (stub) | `requirements.txt`, `pyproject.toml`, `Pipfile` |
| Rust | 🔲 Phase 2 (stub) | `Cargo.toml` |
| Java/Kotlin | 🔲 Phase 2 (stub) | `pom.xml`, `build.gradle`, `build.gradle.kts` |
| Swift | 🔲 Phase 2 (stub) | `Package.swift` |

## Scripts

```bash
pnpm dev       # Development server (Turbopack)
pnpm build     # Production build
pnpm start     # Production server
pnpm lint      # ESLint
```

## License

MIT
