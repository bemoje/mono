/** What the agents at work are doing, as a row and its values show it. */
import type { LiveAgent } from '../../../src/status/statusLive'
import type { SiteDialog } from '../../../src/page/statusPage'
import type { SiteRow } from '../../../src/page/statusPage'
import { age } from './ages'

export type Live = Readonly<Record<string, LiveAgent>>

/** When a row last had news: its own, or newer, that of an agent of it at work. */
export function newsOf(row: SiteRow, live: Live): string {
  let latest = row.newsAt ?? ''
  for (const agent of row.atWork ?? []) {
    const at = live[agent]?.at
    if (at && at > latest) {
      latest = at
    }
  }
  return latest
}

/** A row's state: its own, or "quiet 40 min" when it has agents at work and no news for that long. */
export function stateOf(row: SiteRow, live: Live, now: number, quietMs: number): SiteRow['state'] {
  if (row.state && row.atWork?.length) {
    const news = newsOf(row, live)
    if (news && now - Date.parse(news) >= quietMs) {
      return { word: `quiet ${age(now, news)}`, tone: 'attn' }
    }
  }
  return row.state
}

/** The sum of what an agent's files added or took away. */
export function sumOf(agent: LiveAgent, what: 'plus' | 'minus'): number {
  return agent.files.reduce((sum, file) => {
    return sum + file[what]
  }, 0)
}

export function committedCount(agent: LiveAgent): number {
  return agent.files.filter((file) => {
    return file.committed
  }).length
}

type FilesDialog = Extract<SiteDialog, { readonly kind: 'files' }>

/** One file of a Files dialog: what the commits and the live entry of an agent say of it. */
export type FileEntry = {
  readonly path: string
  readonly name: string
  readonly state: string
  readonly plus?: number
  readonly minus?: number
  readonly committed: boolean
  readonly at?: string
  /** The worktree it can be opened in; none once its agent has stopped. */
  readonly worktree: string
}

export type FileFolder = { readonly folder: string; readonly files: readonly FileEntry[] }

/**
 * The files of a Files dialog: what the commits say, with what the live entries of its agents say laid over it; by
 * folder, the newest touched first. A file is linked into an agent's worktree only while that agent is at work: its
 * worktree goes when it stops.
 */
export function filesOf(dialog: FilesDialog, live: Live, atWork: readonly string[]): FileFolder[] {
  const byPath = new Map<string, FileEntry>()
  const entry = (path: string, rest: Omit<FileEntry, 'path' | 'name'>): FileEntry => {
    return { path, name: path.slice(path.lastIndexOf('/') + 1), ...rest }
  }
  for (const path of dialog.committed) {
    byPath.set(path, entry(path, { state: 'changed', committed: true, worktree: '' }))
  }
  for (const agent of dialog.agents) {
    const one = live[agent]
    for (const file of one?.files ?? []) {
      const worktree = atWork.includes(agent) ? (one?.worktree ?? '') : ''
      byPath.set(file.path, entry(file.path, { ...file, worktree }))
    }
  }
  const folders = new Map<string, FileEntry[]>()
  for (const path of [...byPath.keys()].sort()) {
    const cut = path.lastIndexOf('/')
    const folder = cut === -1 ? '.' : path.slice(0, cut)
    folders.set(folder, [...(folders.get(folder) ?? []), byPath.get(path) as FileEntry])
  }
  return [...folders].map(([folder, files]) => {
    return {
      folder,
      files: files.toSorted((a, b) => {
        return (b.at ?? '').localeCompare(a.at ?? '') || a.path.localeCompare(b.path)
      }),
    }
  })
}

/** What a Files dialog says in its head: how many files, what they added and took away, how many are not committed. */
export function filesSummary(sum: string | undefined, folders: readonly FileFolder[]): string {
  const files = folders.flatMap((folder) => {
    return folder.files
  })
  const plus = files.reduce((total, file) => {
    return total + (file.plus ?? 0)
  }, 0)
  const minus = files.reduce((total, file) => {
    return total + (file.minus ?? 0)
  }, 0)
  const loose = files.filter((file) => {
    return !file.committed
  }).length
  const counted = `${files.length} files, +${plus} -${minus}${loose ? `, ${loose} not committed yet` : ''}`
  return sum ? `${sum}: ${counted}` : counted
}
