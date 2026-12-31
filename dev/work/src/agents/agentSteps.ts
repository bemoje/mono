import { WORK_APP_DIRECTORIES } from '@bemoje/devkit/src/repo/config/WORK_APP_DIRECTORIES'
import { WORK_STEP_BOUNDS } from '@bemoje/devkit/src/repo/config/WORK_STEP_BOUNDS'
import { isObject } from '@bemoje/is/isObject'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import path from 'node:path'
import { shortenedText } from '../shortenedText'
import { waitWordsIn } from './shellCommands'
import type { WaitWords } from './shellCommands'

const INPUT_MAX_LENGTH = 80

/** The step of a sub agent that runs now: a tool call, or the time since one ended. */
export type AgentStep = {
  /** Claude Code's ID of the call that runs, or that ended last. */
  readonly call: string
  /** The tool and a short form of its input; none while the agent thinks. */
  readonly what?: string
  readonly since: string
  /** What the `yarn work wait` it runs waits for, as written. */
  readonly waitsFor?: WaitWords
}

/** The start or the end of a tool call. */
export type StepChange = Omit<AgentStep, 'since'> & {
  readonly isStart: boolean
  readonly at: string
  /** What the further `yarn work wait` of the same command wait for. */
  readonly alsoWaitsFor?: readonly WaitWords[]
}

/** Yellow when a step takes long, red when it takes longer. */
export type StepDot = 'yellow' | 'red'

/** A step as the status and the site show it. */
export type ShownStep = {
  /** The tool and a short form of its input, or that the agent thinks. */
  readonly what: string
  readonly since: string
  /** How long it has run when it was gathered. */
  readonly ageMs: number
  readonly dot?: StepDot
  /** What the agent waits for with `yarn work wait`, as `gate w-1-laws`. */
  readonly wait?: string
  /** When that wait started. */
  readonly waitSince?: string
}

/**
 * The step after a call started or ended. The hooks run out of order, so a start that comes after its end, or after a
 * later call started, is passed over, and an end of another call than the one that runs changes nothing.
 */
export function stepAfter(step: AgentStep | undefined, change: StepChange): AgentStep {
  const { isStart, at, call, what, waitsFor } = change
  if (isStart) {
    const isOverAlready = step !== undefined && step.what === undefined && call !== '' && step.call === call
    const isOvertaken = step?.what !== undefined && at < step.since
    return isOverAlready || isOvertaken
      ? step
      : { call, since: at, ...(what ? { what } : {}), ...(waitsFor ? { waitsFor } : {}) }
  }
  const isAnotherRunning = step?.what !== undefined && step.call !== call
  return isAnotherRunning ? step : { call, since: at }
}

/**
 * The change that the input of a hook before or after a tool call says, at the ISO time `at`. Of a shell command only
 * its description or what it waits for is kept, never the command: it may hold a secret.
 */
export function stepChangeOf(hookInput: unknown, at: string, mainCheckout: string): StepChange {
  const input = isObject(hookInput) ? hookInput : {}
  const isStart = input.hook_event_name === 'PreToolUse'
  const call = typeof input.tool_use_id === 'string' ? input.tool_use_id : ''
  if (!isStart) {
    return { isStart, call, at }
  }
  const toolInput = isObject(input.tool_input) ? input.tool_input : {}
  const tool = typeof input.tool_name === 'string' ? input.tool_name : 'tool'
  const [waitsFor, ...alsoWaitsFor] = typeof toolInput.command === 'string' ? waitWordsIn(toolInput.command) : []
  const short = waitsFor
    ? `yarn work wait ${waitsFor.what} ${waitsFor.name}`
    : shortInputOf(toolInput, mainCheckout)
  const what = short ? `${tool}: ${shortenedText(short, INPUT_MAX_LENGTH)}` : tool
  const more = alsoWaitsFor.length > 0 ? { alsoWaitsFor } : {}
  return { isStart, call, at, what, ...(waitsFor ? { waitsFor } : {}), ...more }
}

function shortInputOf(toolInput: Record<string, unknown>, mainCheckout: string): string {
  const file = toolInput.file_path ?? toolInput.notebook_path
  if (typeof file === 'string' && file) {
    return shortFileOf(file, mainCheckout)
  }
  const { description } = toolInput
  return typeof description === 'string' ? description.replaceAll(/\s+/g, ' ').trim() : ''
}

// From its checkout; only its name when it is outside the repository
function shortFileOf(file: string, mainCheckout: string): string {
  const relative = path.relative(mainCheckout, path.resolve(mainCheckout, file)).replaceAll('\\', '/')
  if (relative.startsWith('../') || path.isAbsolute(relative)) {
    return path.basename(file)
  }
  const worktrees = `${WORK_APP_DIRECTORIES.worktrees}/`
  return relative.startsWith(worktrees) ? relative.slice(relative.indexOf('/', worktrees.length) + 1) : relative
}

/** The dot of a step, by its age; yellow at once when what it waits for has happened. */
export function stepDotOf(step: { readonly ageMs: number; readonly isWaitOver: boolean }): StepDot | undefined {
  if (step.ageMs > minutesToMs(WORK_STEP_BOUNDS.redAfterMinutes)) {
    return 'red'
  }
  const isLong = step.ageMs > minutesToMs(WORK_STEP_BOUNDS.yellowAfterMinutes)
  return isLong || step.isWaitOver ? 'yellow' : undefined
}
