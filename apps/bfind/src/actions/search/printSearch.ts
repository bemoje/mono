import type { Config } from '../../config'
import type { Found } from './Search'
import { NewestIndex } from './paths/NewestIndex'
import { Search } from './Search'
import type { SearchOptions } from './SearchOptions'
import { givenUpNotice } from './givenUpNotice'
import { pathWithPlace } from './content/places'
import { regexProblem } from './content/contentTerms'
import { searchesTooMuch } from './Search'
import { unindexedNotice } from './unindexedNotice'

/**
 * Searches once, without the prompt, and prints the paths found, a line each, for a pipe: all of them, once the
 * contents (`-t`) are searched. When there is no index yet, it waits for it to be built. The exit code is 1
 * when nothing is found, as of grep. Files that the search of the contents gave up are told of on stderr. With
 * line numbers, each path has the place of its match after it. When nothing is indexed in the directory searched,
 * that is told on stderr.
 */
export async function printSearch(config: Config, options: SearchOptions): Promise<void> {
  if (options.action?.length) {
    throw new Error('-a says what enter in the prompt does: without the prompt, the paths are printed.')
  }
  if (searchesTooMuch(options)) {
    throw new Error('Give two characters or more of the path, or another option to search by.')
  }
  const problem = regexProblem(options)
  if (problem) {
    throw new Error(problem)
  }
  const { fspaths, places, tooSlow, unindexed } = await findAll(config, options)
  for (const fspath of fspaths) {
    console.log(pathWithPlace(fspath, places?.get(fspath)))
  }
  if (tooSlow) {
    console.error(givenUpNotice(tooSlow))
  }
  if (unindexed) {
    console.error(unindexed)
  }
  if (!fspaths.length) {
    process.exitCode = 1
  }
}

type AllFound = { fspaths: string[]; places?: ReadonlyMap<string, string>; tooSlow: number; unindexed?: string }

// Waits for an index and for the search of the contents. Rejects when there is
// no index and it cannot be built
async function findAll(config: Config, options: SearchOptions): Promise<AllFound> {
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
      const unindexed = fspaths.length ? undefined : unindexedNotice(config, index, options)
      all.resolve({ fspaths, places: content?.places, tooSlow: content?.tooSlow ?? 0, unindexed })
    } else if (!paths && index.failed()) {
      all.reject(new Error(index.status()))
    }
  }
  const index = new NewestIndex(config, check)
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
