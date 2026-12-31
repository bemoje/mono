import { parseFirstSeenTimes } from './parseFirstSeenTimes'
import { runGit } from '../test/runGit'

const LOG_OF_ADDED_AND_RENAMED = [
  'log',
  '--all',
  '--topo-order',
  '--reverse',
  '-M',
  '--diff-filter=AR',
  '--name-status',
  '--format=commit%x09%at',
] as const

/** When each file was first committed in a git repo, by its path from the root of that repo. */
export async function readFirstSeenTimes(
  options: {
    /** A directory of the repo. Defaults to the repo root. */
    cwd?: string
    /** Options of git itself, before its command. */
    gitArgs?: readonly string[]
  } = {}
): Promise<Map<string, number>> {
  const { cwd, gitArgs = [] } = options
  return parseFirstSeenTimes(await runGit([...gitArgs, ...LOG_OF_ADDED_AND_RENAMED], { cwd }))
}
