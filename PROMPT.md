# DevScan — Project Planning & Implementation

## Overview

Build a full-stack web application called **DevScan** that scans a developer's
filesystem to monitor all software projects. It runs as a Docker Compose service
and is accessible via browser at http://localhost:3000.

## Tech Stack

- **Frontend + Backend**: Next.js 15 (App Router), TypeScript
- **UI**: shadcn/ui, Tailwind CSS v4, Lucide icons
- **Git integration**: `simple-git` npm package
- **Dependency checks**: `npm-check-updates` (programmatic API)
- **Containerization**: Docker Compose with host volume mounts (read-write for
  operations like npm install/update)
- **State**: No persistent DB needed — snapshot-based (live scan on demand)
- **Package manager**: pnpm (prefer pnpm workspaces awareness)

## Docker Compose Architecture

````yaml
services:
  app:
    build: .
    ports: ["3000:3000"]
    volumes:
      - /Users:/host/Users:rw        # macOS home dirs
      - /home:/host/home:rw          # Linux home dirs
      - /var/run/docker.sock:/var/run/docker.sock:ro  # optional: docker info
    environment:
      - SCAN_PATHS=/host/Users,/host/home
      - EXCLUDE_PATHS=node_modules,.git,dist,.next,build,target,.cache
Project Structure
text
DevScan/
├── docker-compose.yml
├── Dockerfile
├── next.config.ts
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Dashboard
│   │   ├── projects/page.tsx           # Projects list
│   │   ├── projects/[id]/page.tsx      # Project detail
│   │   └── api/
│   │       ├── scan/route.ts           # Full filesystem scan
│   │       ├── system-info/route.ts    # Installed software versions
│   │       ├── project/[id]/
│   │       │   ├── git/route.ts        # Git status/operations
│   │       │   ├── deps/route.ts       # Dependencies check
│   │       │   └── actions/route.ts    # npm install, update, clean
│   │       └── projects/route.ts       # List scanned projects
│   ├── lib/
│   │   ├── scanner.ts          # Recursive filesystem walk
│   │   ├── git-analyzer.ts     # simple-git wrapper
│   │   ├── deps-analyzer.ts    # npm-check-updates + npm audit wrapper
│   │   ├── system-info.ts      # Detect installed runtimes/tools
│   │   └── project-detector.ts # Detect project type from config files
│   └── components/
│       ├── dashboard/
│       │   ├── SystemInfoCard.tsx
│       │   └── SummaryStats.tsx
│       ├── projects/
│       │   ├── ProjectCard.tsx
│       │   ├── ProjectList.tsx
│       │   ├── GitStatusBadge.tsx
│       │   └── DepsStatusBadge.tsx
│       └── ui/               # shadcn components
Features to Implement
1. Dashboard Page (/)
System info card: detected versions of Node.js, npm, pnpm, yarn, Python,
Git, Rust/cargo, Java, Swift, Docker — run via child_process.execSync

Summary stats: total projects found, total node_modules size, projects with
outdated deps, repos with uncommitted changes, repos with unpushed commits

"Run Scan" button that triggers full filesystem scan with progress indicator

2. Scanner (lib/scanner.ts)
Recursive walk starting from SCAN_PATHS env variable (comma-separated)

Skip dirs in EXCLUDE_PATHS

Detect project types by presence of:

package.json → Node/JS project

requirements.txt / pyproject.toml / Pipfile → Python (phase 2)

Cargo.toml → Rust (phase 2)

pom.xml / build.gradle / build.gradle.kts → Java/Kotlin (phase 2)

Package.swift → Swift (phase 2)

.git → any project with git

For each project extract:

id: base64 of absolute path

name: directory name

path: absolute path (inside container)

type: 'node' | 'python' | 'rust' | 'java' | 'swift' | 'unknown'

stack: detected framework (Next.js, Vite, Astro, Express, etc.)

hasGit: boolean

hasNodeModules: boolean (only node projects)

nodeModulesSize: number in bytes

packageManager: 'npm' | 'pnpm' | 'yarn' | 'bun' detected from lock file

lastModified: date of most recent file change

3. Git Analyzer (lib/git-analyzer.ts)
Use simple-git to extract for each project:

Current branch name

ahead / behind counts vs remote

modified / staged / untracked file counts

Last commit: hash (short), message, author, date

Stash count

Remote URL

Is repo clean (boolean)

4. Deps Analyzer (lib/deps-analyzer.ts)
Use npm-check-updates programmatic API:

typescript
import ncu from 'npm-check-updates';
const upgrades = await ncu({
  packageFile: `${projectPath}/package.json`,
  upgrade: false,  // dry-run
  jsonUpgraded: true
});
Also run npm audit --json via child_process for vulnerabilities.
Detect unused dependencies optionally via depcheck.
Return:

outdated: array of { name, current, wanted, latest, type }

vulnerabilities: { low, moderate, high, critical }

unused: string[] (optional)

5. Actions API (api/project/[id]/actions/route.ts)
POST endpoint accepting action field:

install: run npm install / pnpm install based on packageManager

update-patch: ncu --target patch -u && install

update-minor: ncu --target minor -u && install

update-major: ncu --target major -u && install

clean: remove node_modules directory

git-pull: simple-git(path).pull()

git-fetch: simple-git(path).fetch()
Stream output via Server-Sent Events (SSE) so the user sees real-time logs.

6. Projects List Page (/projects)
Table/grid view with filters:

Filter by: type, stack, git status, deps status, package manager

Sort by: name, lastModified, nodeModulesSize, outdated count

Each row shows: name, path, stack badge, git status badge, deps badge,
node_modules size, quick action buttons

7. Project Detail Page (/projects/[id])
Tabs:

Overview: metadata, stack info, last modified

Dependencies: table of all deps with current/wanted/latest versions,
update buttons per-package or bulk, vulnerabilities section

Git: visual git status (modified files list, branch info, ahead/behind
indicator), action buttons (pull, fetch)

Actions log: history of operations run in this session

UI/UX Requirements
Dark mode by default (developer tool)

Responsive layout

Loading states with skeleton components during scan

Toast notifications for completed actions

Progress bar during filesystem scan

Color coding: green=ok, yellow=warnings, red=errors/vulnerabilities

Monospace font for paths and commit hashes

Implementation Phases
Phase 1 (implement now):

Docker Compose setup with volume mounts

Full scanner for Node.js projects

Git analyzer

Deps analyzer (npm-check-updates + audit)

Dashboard with system info

Projects list and detail pages

All actions for Node.js projects

Phase 2 (scaffold but don't implement):

Python, Rust, Java/Kotlin, Swift project detection and analysis

Create the detector stubs in project-detector.ts with TODO comments

Important Notes
All filesystem paths inside the container are prefixed with /host/
(from volume mount). Strip this prefix when displaying to user.

Handle permission errors gracefully (some dirs may not be readable)

Scan should be async with streaming progress updates via SSE

Operations that modify files (install, update, clean) must confirm
with the user before executing

The app runs on macOS (Apple Silicon M2) as primary target

text

***

Puoi incollare questo prompt direttamente in **Claude Code** (`claude` CLI) nella root di una cartella vuota `DevScan/` e lui pianificherà e implementerà tutto il Phase 1 in autonomia. Ti consiglio di iniziare con:

```bash
mkdir DevScan && cd DevScan
claude  # poi incolla il prompt
````
