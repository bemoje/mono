import { isObject } from '@bemoje/is/isObject'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { toError } from '@bemoje/fn/toError'
import { wordsOfFailure } from './runFailure'

/** Runs GitHub's gh with `args` in the directory `cwd` and gives what it printed. Throws when it fails. */
export type RunGh = (args: readonly string[], cwd: string) => string

const STATES = ['OPEN', 'CLOSED', 'MERGED'] as const

export type PullRequest = {
  /** Closed is without being merged. */
  readonly state: (typeof STATES)[number]
  readonly isDraft: boolean
  readonly url: string
}

/** Runs gh in a child process and waits for it. */
export const runGh: RunGh = (args, cwd) => {
  return String(runProgramSync('gh', args, { cwd }).stdout)
}

/** The pull request of the branch of a work, also a merged one whose branch is gone; none when it has none. */
export function readPullRequest(checkout: string, handle: string, run: RunGh): PullRequest | undefined {
  let printed: string
  try {
    printed = run(['pr', 'view', handle, '--json', 'state,isDraft,url'], checkout)
  } catch (error) {
    if (wordsOfFailure(error).includes('no pull requests found')) {
      return undefined
    }
    throw toError(error)
  }
  return pullRequestOf(printed)
}

/** The pull request in what `gh pr view --json state,isDraft,url` printed. */
export function pullRequestOf(printed: string): PullRequest {
  const read: unknown = JSON.parse(printed)
  const fields = isObject(read) ? read : {}
  const state = STATES.find((one) => {
    return one === fields.state
  })
  if (!state || typeof fields.url !== 'string') {
    throw new Error(`gh gives no state and address of a pull request: ${printed}`)
  }
  return { state, isDraft: fields.isDraft === true, url: fields.url }
}

/** Marks the pull request of the branch of a work, a draft, ready for review. */
export function markPullRequestReady(checkout: string, handle: string, run: RunGh): void {
  run(['pr', 'ready', handle], checkout)
}
