import type { RunDevkit } from './runDevkit'
import { requireReport } from './requireReport'
import { toError } from '@bemoje/fn/toError'

type Job = {
  readonly names: readonly string[]
  /** The state of the repo it was asked for in, as one text. */
  readonly stateKey: string
  /** Whether it goes before all that waits, and stops a making that is not so itself. */
  readonly isNext: boolean
}

// The job whose process runs
type Making = Job & { readonly since: string; readonly stopping: AbortController }

/** Why the last making of a report did not write it, and for which state. */
export type Unwritten = { readonly why: string; readonly stateKey: string }

/** Makes stored reports, one process at a time. */
export type ReportMaker = {
  /**
   * Queues the reports, but for those that wait already or are being made. What a making had not written when it was
   * stopped is made last.
   */
  readonly make: (job: Job) => void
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
  let making: Making | undefined
  let revision = 0
  const unwritten = new Map<string, Unwritten>()

  const isUnderWay = (name: string): boolean => {
    return making !== undefined && making.names.includes(name) && !isWrittenSince(name, making.since)
  }

  // Devkit makes the reports of a run one after another, in the order of the
  // names
  const isMadeNow = (name: string): boolean => {
    return making?.names.find(isUnderWay) === name
  }

  const isWaiting = (name: string): boolean => {
    return waiting.some((job) => {
      return job.names.includes(name)
    })
  }

  async function makeAndJudge({ names, stateKey, since, stopping }: Making): Promise<void> {
    const why = await whatItSaid(names, stopping.signal)
    const left = names.filter((name) => {
      return !isWrittenSince(name, since)
    })
    if (stopping.signal.aborted) {
      const rest = { names: left, stateKey, isNext: false }
      waiting.push(...withoutNames([rest], waiting.flatMap(namesOf)))
      return
    }
    for (const name of left) {
      unwritten.set(name, { why: why || 'devkit did not write it', stateKey })
    }
  }

  async function whatItSaid(names: readonly string[], stop: AbortSignal): Promise<string> {
    const isSlowOne = names.some((name) => {
      return requireReport(name).kind === 'slow'
    })
    // Every error is taken: whatever stops the run is why nothing was written
    try {
      return (await runDevkit(['report', 'write', ...(isSlowOne ? ['--slow'] : []), ...names], { stop })).stderr
    } catch (error) {
      return toError(error).message
    }
  }

  function startNext(): void {
    const job = making ? undefined : waiting.shift()
    if (!job) {
      return
    }
    making = { ...job, since: new Date().toISOString(), stopping: new AbortController() }
    revision += 1
    void makeAndJudge(making).finally(() => {
      making = undefined
      revision += 1
      startNext()
    })
  }

  return {
    make({ names, stateKey, isNext }) {
      const wanted = names.filter((name) => {
        return isNext ? !isMadeNow(name) : !isUnderWay(name) && !isWaiting(name)
      })
      if (!wanted.length) {
        return
      }
      for (const name of wanted) {
        unwritten.delete(name)
      }
      const others = withoutNames(waiting, wanted)
      const added = { names: wanted, stateKey, isNext }
      waiting = isNext ? [added, ...others] : [...others, added]
      if (isNext && making && !making.isNext) {
        making.stopping.abort()
      }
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

function namesOf({ names }: Job): readonly string[] {
  return names
}

// The jobs with none of the names; one left with no name is gone
function withoutNames(jobs: readonly Job[], names: readonly string[]): Job[] {
  return jobs.flatMap((job) => {
    const left = job.names.filter((name) => {
      return !names.includes(name)
    })
    return left.length ? [{ ...job, names: left }] : []
  })
}
