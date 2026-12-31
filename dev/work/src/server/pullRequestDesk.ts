import type { SitePullRequest } from './siteTypes'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { pullRequestOf } from '../git/pullRequest'
import { runProgram } from '@bemoje/run/runProgram'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import { wordsOfFailure } from '../git/runFailure'

const ASK_AGAIN_AFTER_MS = minutesToMs(1)
const ASK_TIMEOUT_MS = secondsToMs(30)
// Its address is a link of the page: nothing but the web's
const NUMBER_IN_URL_PATTERN = /^https:\/\/\S+\/pull\/(\d+)/

/** Runs GitHub's gh with `args` in the directory `cwd` and resolves to what it printed. Rejects when it fails. */
export type AskGh = (args: readonly string[], cwd: string) => Promise<string>

/** The pull requests of works as the server knows them: it asks GitHub behind the answers, none of which waits. */
export type PullRequestDesk = {
  /** What is known of it now, asked again when it was not for a while. */
  readonly of: (handle: string, now: number) => SitePullRequest | undefined
  /** What is known of each work asked about, by its handle, with nothing asked. */
  readonly known: () => Readonly<Record<string, SitePullRequest>>
  /** Another text once one of them has changed. */
  readonly mark: () => string
}

type Known = { askedAt: number; pullRequest?: SitePullRequest }

/** Keeps what gh says of each work a page asks about, in memory, asking at most once a minute for each. */
export function pullRequestDeskOf(mainCheckout: string, ask: AskGh = askGh): PullRequestDesk {
  const known = new Map<string, Known>()
  let changes = 0
  const askAbout = async (handle: string, entry: Known) => {
    const answer = await answerAbout(handle, mainCheckout, ask)
    if (answer && JSON.stringify(answer.pullRequest) !== JSON.stringify(entry.pullRequest)) {
      entry.pullRequest = answer.pullRequest
      changes += 1
    }
  }
  return {
    of: (handle, now) => {
      const entry = known.get(handle) ?? { askedAt: Number.NEGATIVE_INFINITY }
      known.set(handle, entry)
      if (now - entry.askedAt >= ASK_AGAIN_AFTER_MS) {
        entry.askedAt = now
        void askAbout(handle, entry)
      }
      return entry.pullRequest
    },
    known: () => {
      return Object.fromEntries(
        [...known].flatMap(([handle, { pullRequest }]) => {
          return pullRequest ? [[handle, pullRequest] as const] : []
        })
      )
    },
    mark: () => {
      return String(changes)
    },
  }
}

async function askGh(args: readonly string[], cwd: string): Promise<string> {
  const { stdout } = await runProgram('gh', args, { cwd, timeout: ASK_TIMEOUT_MS })
  return String(stdout)
}

// None when gh could not say: what is known stays
async function answerAbout(
  handle: string,
  mainCheckout: string,
  ask: AskGh
): Promise<{ readonly pullRequest?: SitePullRequest } | undefined> {
  try {
    const printed = await ask(['pr', 'view', handle, '--json', 'state,isDraft,url'], mainCheckout)
    const pullRequest = sitePullRequestOf(printed)
    return pullRequest ? { pullRequest } : undefined
  } catch (error) {
    return wordsOfFailure(error).includes('no pull requests found') ? {} : undefined
  }
}

function sitePullRequestOf(printed: string): SitePullRequest | undefined {
  const { state, isDraft, url } = pullRequestOf(printed)
  const number = NUMBER_IN_URL_PATTERN.exec(url)?.[1]
  if (number === undefined) {
    return undefined
  }
  const open = isDraft ? 'draft' : 'open'
  const ended = state === 'MERGED' ? 'merged' : 'closed'
  return { number: Number(number), url, state: state === 'OPEN' ? open : ended }
}
