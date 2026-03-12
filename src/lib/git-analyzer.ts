import { simpleGit } from 'simple-git'
import type { GitInfo, CommitEntry } from '@/types'

export async function analyzeGit(projectPath: string): Promise<GitInfo> {
  const git = simpleGit(projectPath)

  const defaultInfo: GitInfo = {
    branch: 'unknown',
    remoteBranch: null,
    ahead: 0,
    behind: 0,
    modified: 0,
    staged: 0,
    untracked: 0,
    lastCommit: null,
    stashCount: 0,
    remoteUrl: null,
    isClean: true,
    recentCommits: [],
    branches: [],
    tags: [],
    modifiedFiles: [],
    stagedFiles: [],
    untrackedFiles: [],
  }

  try {
    const isRepo = await git.checkIsRepo()
    if (!isRepo) return defaultInfo

    const [status, remotes] = await Promise.all([
      git.status(),
      git.getRemotes(true),
    ])

    // Fetch additional data in parallel, tolerating individual failures
    const [logResult, stashResult, branchResult, tagsResult] = await Promise.allSettled([
      git.log({ maxCount: 10 }),
      git.stashList(),
      git.branchLocal(),
      git.tags(),
    ])

    // Recent commits
    const recentCommits: CommitEntry[] = []
    if (logResult.status === 'fulfilled') {
      for (const entry of logResult.value.all) {
        recentCommits.push({
          hash: entry.hash.slice(0, 7),
          message: (entry.message ?? '').split('\n')[0]!,
          author: entry.author_name,
          date: entry.date,
        })
      }
    }

    const stashCount = stashResult.status === 'fulfilled' ? stashResult.value.total : 0

    const branches: string[] = []
    if (branchResult.status === 'fulfilled') {
      branches.push(...branchResult.value.all.filter((b) => !b.startsWith('remotes/')))
    }

    // Last 5 tags (tags() returns alphabetical — reverse for newest-first heuristic)
    const tags: string[] = []
    if (tagsResult.status === 'fulfilled') {
      tags.push(...[...tagsResult.value.all].reverse().slice(0, 5))
    }

    const lastCommit = recentCommits[0] ?? null

    return {
      branch: status.current ?? 'HEAD',
      remoteBranch: status.tracking ?? null,
      ahead: status.ahead,
      behind: status.behind,
      modified: status.modified.length,
      staged: status.staged.length,
      untracked: status.not_added.length,
      lastCommit,
      stashCount,
      remoteUrl: remotes[0]?.refs?.fetch ?? null,
      isClean: status.isClean(),
      recentCommits,
      branches,
      tags,
      modifiedFiles: status.modified,
      stagedFiles: status.staged,
      untrackedFiles: status.not_added,
    }
  } catch {
    return defaultInfo
  }
}
