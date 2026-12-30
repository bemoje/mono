import type { RunDevkit } from './runDevkit'
import { requireReport } from './requireReport'
import { toError } from '@bemoje/fn/toError'

// What to make, and the state of the repo it was asked for in, as one text
type Job = { readonly names: readonly string[]; readonly stateKey: string }

/** Why the last making of a report did not write it, and for which state. */
export type Unwritten = { readonly why: string; readonly stateKey: string }

/** Makes stored reports, one process at a time. */
export type ReportMaker = {
  /**
   * Queues the reports, ahead of those waiting if asked. One that waits already, or is being made and not yet
   * written, is not queued again.
   */
  readonly make: (job: Job, how?: { readonly isNext?: boolean }) => void
  readonly isBeingMade: (name: string) => boolean
  readonly unwrittenOf: (name: string) => Unwritten | undefined
  /** Another number each time a making starts or ends. */
  readonly revision: () => number
}

/** A maker that runs devkit by `runDevkit`; `isWrittenSince` says whether a report's file is that new. */
export function reportMaker(
  runDevkit: RunDevkit,
  isWrittenSince: (name: string, since: string) => boolean
): ReportMaker {
  let waiting: Job[] = []
  let making: (Job & { readonly since: string }) | undefined
  let revision = 0
  const unwritten = new Map<string, Unwritten>()

  const isUnderWay = (name: string): boolean => {
    return making !== undefined && making.names.includes(name) && !isWrittenSince(name, making.since)
  }

  const isWaiting = (name: string): boolean => {
    return waiting.some((job) => {
      return job.names.includes(name)
    })
  }

  async function makeAndJudge(job: Job, since: string): Promise<void> {
    const why = await whatItSaid(job.names)
    for (const name of job.names) {
      if (!isWrittenSince(name, since)) {
        unwritten.set(name, { why: why || 'devkit did not write it', stateKey: job.stateKey })
      }
    }
  }

  async function whatItSaid(names: readonly string[]): Promise<string> {
    const isSlowOne = names.some((name) => {
      return requireReport(name).kind === 'slow'
    })
    // Every error is taken: whatever stops the run is why nothing was written
    try {
      return (await runDevkit(['report', 'write', ...(isSlowOne ? ['--slow'] : []), ...names])).stderr
    } catch (error) {
      return toError(error).message
    }
  }

  function startNext(): void {
    const job = making ? undefined : waiting.shift()
    if (!job) {
      return
    }
    making = { ...job, since: new Date().toISOString() }
    revision += 1
    void makeAndJudge(job, making.since).finally(() => {
      making = undefined
      revision += 1
      startNext()
    })
  }

  return {
    make({ names, stateKey }, how = {}) {
      const wanted = names.filter((name) => {
        return !isUnderWay(name) && (how.isNext || !isWaiting(name))
      })
      if (!wanted.length) {
        return
      }
      for (const name of wanted) {
        unwritten.delete(name)
      }
      const others = waiting.flatMap((job) => {
        const left = job.names.filter((name) => {
          return !wanted.includes(name)
        })
        return left.length ? [{ ...job, names: left }] : []
      })
      const added = { names: wanted, stateKey }
      waiting = how.isNext ? [added, ...others] : [...others, added]
      startNext()
    },
    isBeingMade: (name) => {
      return isWaiting(name) || isUnderWay(name)
    },
    unwrittenOf: (name) => {
      return unwritten.get(name)
    },
    revision: () => {
      return revision
    },
  }
}
