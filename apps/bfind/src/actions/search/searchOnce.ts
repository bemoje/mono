import type { Config } from '../../config'
import type { Found } from './Search'
import { NewestIndex } from './paths/NewestIndex'
import type { Option } from '@bemoje/cli/Option'
import { Search } from './Search'
import type { SearchOptions } from './SearchOptions'
import { givenUpNotice } from './givenUpNotice'
import { hasActions } from './searchActions'
import { openProblem } from './openFiles'
import { regexProblem } from './content/contentTerms'
import { runSearchActions } from './runSearchActions'
import { searchesTooMuch } from './Search'
import { unindexedNotice } from './unindexedNotice'

/**
 * Searches once, without the prompt, and does with all the files found what the options say: without any action it
 * prints their paths, a line each, for a pipe. `commandLine` is the words that search for them. When there is no
 * index yet, it waits for it to be built. The exit code is 1 when nothing is found, as of grep, and nothing is done
 * then. Files that the search of the contents gave up are told of on stderr. When nothing is indexed in the directory
 * searched, that is told on stderr. Throws, before anything is done, for more files than are opened at most.
 */
export async function searchOnce(
  config: Config,
  options: SearchOptions,
  commandLine: string[],
  /** those of `bfind index` that decide what the index holds */
  indexOptions: readonly Option[]
): Promise<void> {
  if (searchesTooMuch(options)) {
    throw new Error('Give two characters or more of the path, or another option to search by.')
  }
  const problem = regexProblem(options)
  if (problem) {
    throw new Error(problem)
  }
  const { fspaths, places = new Map(), tooSlow, unindexed } = await findAll(config, options, indexOptions)
  if (fspaths.length) {
    const tooMany = openProblem(options, fspaths.length)
    if (tooMany) {
      throw new Error(`${tooMany} ${fspaths.length} are found.`)
    }
    const actions = hasActions(options) ? options : { pipe: true }
    await runSearchActions(actions, { fspaths, places, commandLine })
  } else {
    process.exitCode = 1
  }
  if (tooSlow) {
    console.error(givenUpNotice(tooSlow))
  }
  if (unindexed) {
    console.error(unindexed)
  }
}

type AllFound = { fspaths: string[]; places?: ReadonlyMap<string, string>; tooSlow: number; unindexed?: string }

// Waits for an index and for the search of the contents. Rejects when there is
// no index and it cannot be built
async function findAll(
  config: Config,
  options: SearchOptions,
  indexOptions: readonly Option[]
): Promise<AllFound> {
  const all = Promise.withResolvers<AllFound>()
  let found: Found | undefined
  // Called when the index or how far the search is changed
  const check = () => {
    // Until there is an index
    if (!found?.paths) {
      found = search.find(options)
    }
    const { paths, content } = found
    if (paths && (!content || content.done)) {
      const fspaths = content?.matches ?? paths
      const unindexed = fspaths.length ? undefined : unindexedNotice(index, options)
      all.resolve({ fspaths, places: content?.places, tooSlow: content?.tooSlow ?? 0, unindexed })
    } else if (!paths && index.failed()) {
      all.reject(new Error(index.status()))
    }
  }
  const index = new NewestIndex(config, indexOptions, check)
  const search = new Search(index, config.contentSearchMaxSizeMB, check)
  check()
  if (!found?.paths) {
    console.error(index.status())
  }
  try {
    return await all.promise
  } finally {
    index.close()
    search.close()
  }
}
