import type { GateRun } from '../gates/gateRuns'
import type { IsAlive } from '../gates/gateRuns'
import type { Work } from '../works/works'
import { StringDecoder } from 'node:string_decoder'
import fs from 'node:fs'
import { gateLogName } from '../gates/gateLogs'
import { isGateRunning } from '../gates/gateRuns'
import { isProcessAlive } from '../gates/processAlive'
import { newestFailedGate } from '../gates/gateLogs'
import { newestRunningGate } from '../gates/gateLogs'
import { readEvents } from '../database/eventsTable'
import { readGateRuns } from '../database/gateRunsTable'
import { requireOneOpenWork } from '../works/works'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { unlessGone } from '../unlessGone'
import { worksOf } from '../works/works'
import { worktreePathOf } from '../git/worktrees'

const POLL_MILLISECONDS = 250
const CHUNK_BYTES = 64 * 1024

/** What a gate log is followed with: the defaults are the real ones. */
export type GateLogHow = {
  readonly write: (text: string) => void
  readonly isAlive: IsAlive
  /** Milliseconds since 1970. */
  readonly now: () => number
}

const REAL_HOW: Readonly<GateLogHow> = {
  write: (text) => {
    process.stdout.write(text)
  },
  isAlive: isProcessAlive,
  now: Date.now,
}

/**
 * Prints the log of the gate that runs now and follows it until the run ends: of the open work `name` names, or with
 * none the newest of any. When none runs it says so, and names the log of the last failed run of that work's worktree,
 * or of any checkout, when one is kept.
 *
 * @throws When `name` names no open work.
 */
export async function followRunningGate(
  mainCheckout: string,
  name: string | undefined,
  how: GateLogHow = REAL_HOW
): Promise<void> {
  const work = name === undefined ? undefined : requireOneOpenWork(worksOf(readEvents(mainCheckout)), name)
  const runs = readGateRuns(mainCheckout)
  const at = { now: how.now(), isAlive: how.isAlive, ...(work ? { branch: work.handle } : {}) }
  const run = newestRunningGate(mainCheckout, runs, at)
  if (!run) {
    how.write(noneRunningText(mainCheckout, runs, work))
    return
  }
  const branch = run.branch ? ` on ${run.branch}` : ''
  how.write(`--- ${gateLogName(run)}: yarn ${run.gate}${branch}\n`)
  await followToItsEnd(mainCheckout, run, how)
}

function noneRunningText(mainCheckout: string, runs: readonly GateRun[], work: Work | undefined): string {
  const checkout = work && worktreePathOf(mainCheckout, work.handle)
  const failed = newestFailedGate(mainCheckout, runs, checkout)
  const ofWork = work ? ` of ${work.handle}` : ''
  const kept = failed ? `\nThe log of the last failed run: ${gateLogName(failed)}` : ''
  return `No gate${ofWork} runs now.${kept}\n`
}

// The log is opened once and read through that, so its end is read also after a
// run that passed has deleted it
function followToItsEnd(mainCheckout: string, run: GateRun, how: GateLogHow): Promise<void> {
  const file = resolveWritable(mainCheckout, gateLogName(run))
  const decoder = new StringDecoder('utf8')
  let descriptor = openIfThere(file)
  let offset = 0
  const printAdded = () => {
    descriptor ??= openIfThere(file)
    if (descriptor === undefined) {
      return
    }
    const buffer = Buffer.alloc(CHUNK_BYTES)
    let count = fs.readSync(descriptor, buffer, 0, buffer.length, offset)
    while (count > 0) {
      offset += count
      how.write(decoder.write(buffer.subarray(0, count)))
      count = fs.readSync(descriptor, buffer, 0, buffer.length, offset)
    }
  }
  return new Promise((resolve) => {
    const look = () => {
      // Asked before the read, so that what was written before the end is read
      const isOver = !isStillRunning(mainCheckout, run, how)
      printAdded()
      if (isOver) {
        clearInterval(timer)
        if (descriptor !== undefined) {
          fs.closeSync(descriptor)
        }
        resolve()
      }
    }
    const timer = setInterval(look, POLL_MILLISECONDS)
    look()
  })
}

function openIfThere(file: string): number | undefined {
  return unlessGone(() => {
    return fs.openSync(file, 'r')
  })
}

// A seq is given again once its row is deleted, so the start is compared too
function isStillRunning(mainCheckout: string, run: GateRun, how: GateLogHow): boolean {
  return readGateRuns(mainCheckout).some((one) => {
    const isSame = one.seq === run.seq && one.startedAt === run.startedAt
    return isSame && isGateRunning(one, how.now(), how.isAlive)
  })
}
