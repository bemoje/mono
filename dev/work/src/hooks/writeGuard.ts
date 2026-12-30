import type { Work } from '../works/works'
import type { Worktree } from '../git/worktrees'
import type { WrittenEvent } from '../events/writtenEvent'
import fs from 'node:fs'
import { located } from '../works/workDirectories'
import { numberOfHandle } from '../works/workNames'
import path from 'node:path'
import { worksOf } from '../works/works'
import { worktreePathOf } from '../git/worktrees'

/** What a sub agent that writes is of. */
export type WriterStanding =
  | { readonly kind: 'work'; readonly work: Work }
  | { readonly kind: 'closed-work'; readonly handle: string }
  /** Of no work: it looks things up. */
  | { readonly kind: 'lookup' }
  /** Neither its join nor its dispatch is found: it may be of any open work. */
  | { readonly kind: 'unknown'; readonly openWorks: readonly Work[] }
  /** Of a task, which is done on dev. */
  | { readonly kind: 'task' }

/** The standing of a sub agent, by its join; before that, which of a foreground agent is its whole run, by its dispatch. */
export function standingOfWriter(
  events: readonly WrittenEvent[],
  writer: {
    readonly agent: string
    /** Claude Code's ID of the call that started it, when it is known. */
    readonly call: string | undefined
  }
): WriterStanding {
  const start = joinOf(events, writer.agent) ?? dispatchOf(events, writer.call)
  const works = worksOf(events)
  if (!start) {
    const openWorks = works.filter((work) => {
      return !work.closed
    })
    return { kind: 'unknown', openWorks }
  }
  if (start.task !== undefined) {
    return { kind: 'task' }
  }
  if (start.work === undefined) {
    return { kind: 'lookup' }
  }
  const work = works.find((one) => {
    return one.handle === start.work && !one.closed
  })
  return work ? { kind: 'work', work } : { kind: 'closed-work', handle: start.work }
}

function joinOf(events: readonly WrittenEvent[], agent: string): WrittenEvent | undefined {
  return events.find((event) => {
    return event.type === 'agent-joined' && event.agent === agent
  })
}

function dispatchOf(events: readonly WrittenEvent[], call: string | undefined): WrittenEvent | undefined {
  return call === undefined
    ? undefined
    : events.findLast((event) => {
        return event.type === 'agent-dispatched' && event.call === call
      })
}

/**
 * Why a sub agent may not write `file`, with where it may; none when it may. Inside the main checkout it writes only in
 * the worktree and the directory of its work. Outside it, anywhere.
 */
export function writeRefusal(
  /** Absolute. */
  file: string,
  standing: WriterStanding,
  mainCheckout: string
): string | undefined {
  if (standing.kind === 'task' || !isWithin(mainCheckout, file)) {
    return undefined
  }
  const isOpenToIt = directoriesOpenTo(standing, mainCheckout).some((directory) => {
    return isWithin(directory, file)
  })
  return isOpenToIt ? undefined : refusalText(file, standing, mainCheckout)
}

/**
 * Whether `file` is in a worktree of the repository that is neither the main checkout nor of a work, as Claude Code
 * makes for one agent: what is written there is nobody else's. A work's is told by its handle, which its directory and
 * its branch have, also once it is closed.
 */
export function isInWorktreeOfNoWork(
  /** Absolute. */
  file: string,
  worktrees: readonly Worktree[],
  mainCheckout: string
): boolean {
  const main = identityOf(mainCheckout)
  const [holder] = directoriesAbove(realPathOf(file)).flatMap((directory) => {
    const identity = identityOf(directory)
    const worktree = worktrees.find((one) => {
      return identity !== undefined && identityOf(one.path) === identity
    })
    return worktree ? [{ ...worktree, isMain: identity === main }] : []
  })
  return holder !== undefined && !holder.isMain && !isOfWork(holder)
}

function isOfWork({ path: directory, branch = '' }: Worktree): boolean {
  return [path.basename(directory).toLowerCase(), branch].some((name) => {
    return numberOfHandle(name) !== undefined
  })
}

function directoriesOpenTo(standing: WriterStanding, mainCheckout: string): string[] {
  const works = standing.kind === 'work' ? [standing.work] : standing.kind === 'unknown' ? standing.openWorks : []
  return works.flatMap((work) => {
    return [worktreePathOf(mainCheckout, work.handle), paperDirectoryOf(mainCheckout, work)]
  })
}

function paperDirectoryOf(mainCheckout: string, work: Work): string {
  return path.join(mainCheckout, located(mainCheckout, work).directory)
}

// By the directories the file system says are above it: a path may be in
// another case, through a link or by a network name of this machine
function isWithin(directory: string, file: string): boolean {
  const identity = identityOf(directory)
  return directoriesAbove(realPathOf(file)).some((above) => {
    return identity !== undefined && identityOf(above) === identity
  })
}

// The innermost first
function directoriesAbove(file: string): string[] {
  const parent = path.dirname(file)
  return parent === file ? [] : [parent, ...directoriesAbove(parent)]
}

// The same for each path to one directory; none when it is not there
function identityOf(directory: string): string | undefined {
  const stats = fs.statSync(directory, { bigint: true, throwIfNoEntry: false })
  return stats && `${stats.dev}:${stats.ino}`
}

// The real path of as much of it as is there, then the rest as given. A link to
// nothing leads to where a write through it would make a file
function realPathOf(file: string): string {
  if (fs.existsSync(file)) {
    return fs.realpathSync.native(file)
  }
  const parent = path.dirname(file)
  if (parent === file) {
    return file
  }
  return fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink()
    ? realPathOf(path.resolve(parent, fs.readlinkSync(file)))
    : path.join(realPathOf(parent), path.basename(file))
}

function refusalText(file: string, standing: WriterStanding, mainCheckout: string): string {
  switch (standing.kind) {
    case 'work': {
      const { work } = standing
      return `${file} is outside the worktree of ${work.handle}. Write in ${worktreePathOf(mainCheckout, work.handle)}; its papers go in ${paperDirectoryOf(mainCheckout, work)}, temporary files in the scratchpad.`
    }
    case 'closed-work': {
      return `${file} is not written: ${standing.handle} is closed. Say in your report what is still to be done.`
    }
    case 'lookup': {
      return `${file} is not written: this agent is of no work, so in the repository it writes only in a worktree made for itself, and outside it anywhere, as in the scratchpad. Say the change in your report; an agent whose brief begins Work: <handle>.<role> makes it.`
    }
    default: {
      return `${file} is in no worktree of an open work. A sub agent writes only in the worktree of its work and in the scratchpad.`
    }
  }
}
