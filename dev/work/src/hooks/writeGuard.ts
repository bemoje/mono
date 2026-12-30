import type { Work } from '../works/works'
import type { WrittenEvent } from '../events/writtenEvent'
import fs from 'node:fs'
import { isOutsideDirectory } from '@bemoje/devkit/src/repo/files/isOutsideDirectory'
import { located } from '../works/workDirectories'
import path from 'node:path'
import { worksOf } from '../works/works'
import { worktreePathOf } from '../git/worktrees'

/** What a sub agent that writes is of. */
export type WriterStanding =
  | { readonly kind: 'work'; readonly work: Work }
  | { readonly kind: 'closed-work'; readonly handle: string }
  /** Of no work: it looks things up. */
  | { readonly kind: 'lookup' }
  /** Not joined yet, as a foreground agent is until it ends: it may be of any open work. */
  | { readonly kind: 'unknown'; readonly openWorks: readonly Work[] }
  /** Of a task, which is done on dev. */
  | { readonly kind: 'task' }

/** The standing of the sub agent `agent`, by its join. */
export function standingOfWriter(events: readonly WrittenEvent[], agent: string): WriterStanding {
  const join = events.find((event) => {
    return event.type === 'agent-joined' && event.agent === agent
  })
  const works = worksOf(events)
  if (!join) {
    const openWorks = works.filter((work) => {
      return !work.closed
    })
    return { kind: 'unknown', openWorks }
  }
  if (join.task !== undefined) {
    return { kind: 'task' }
  }
  if (join.work === undefined) {
    return { kind: 'lookup' }
  }
  const work = works.find((one) => {
    return one.handle === join.work && !one.closed
  })
  return work ? { kind: 'work', work } : { kind: 'closed-work', handle: join.work }
}

/**
 * Why a sub agent may not write `file`, with where it may; none when it may. Inside the repository it writes only in the
 * worktree and the directory of its work. Outside it, anywhere.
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

function directoriesOpenTo(standing: WriterStanding, mainCheckout: string): string[] {
  const works = standing.kind === 'work' ? [standing.work] : standing.kind === 'unknown' ? standing.openWorks : []
  return works.flatMap((work) => {
    return [worktreePathOf(mainCheckout, work.handle), paperDirectoryOf(mainCheckout, work)]
  })
}

function paperDirectoryOf(mainCheckout: string, work: Work): string {
  return path.join(mainCheckout, located(mainCheckout, work).directory)
}

// By what the file system opens: `..`, links, junctions and case are settled
function isWithin(directory: string, file: string): boolean {
  const fromDirectory = path.relative(realPathOf(directory), realPathOf(file))
  return !isOutsideDirectory(fromDirectory.replaceAll('\\', '/'))
}

// The real path of as much of it as is there, then the rest as given
function realPathOf(file: string): string {
  if (fs.existsSync(file)) {
    return fs.realpathSync.native(file)
  }
  const parent = path.dirname(file)
  return parent === file ? file : path.join(realPathOf(parent), path.basename(file))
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
      return `${file} is not written: this agent is of no work, so it writes nothing inside the repository, only outside it, as in the scratchpad. Say the change in your report; an agent whose brief begins Work: <handle>.<role> makes it.`
    }
    default: {
      return `${file} is in no worktree of an open work. A sub agent writes only in the worktree of its work and in the scratchpad.`
    }
  }
}
