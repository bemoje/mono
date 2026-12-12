import type { Config } from '../../config'
import type { Found } from './Search'
import { NewestIndex } from './paths/NewestIndex'
import { Search } from './Search'
import type { SearchOptions } from './SearchOptions'
import { givenUpNotice } from './givenUpNotice'
import { regexProblem } from './content/contentTerms'
import { searchesTooMuch } from './Search'

/**
 * Searches once, without the prompt, and prints the paths found, a line each, for a pipe: all of them, once the
 * contents (`-t`) are searched. When there is no index yet, it waits for it to be built. The exit code is 1
 * when nothing is found, as of grep. Files that the search of the contents gave up are told of on stderr.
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
  const { fspaths, tooSlow } = await findAll(config, options)
  for (const fspath of fspaths) {
    console.log(fspath)
  }
  if (tooSlow) {
    console.error(givenUpNotice(tooSlow))
  }
  if (!fspaths.length) {
    process.exitCode = 1
  }
}

/**
 * The paths that a search finds, once there is an index and the contents are searched, and how many files that
 * search gave up. Rejects when there is no index and it cannot be built.
 */
async function findAll(config: Config, options: SearchOptions): Promise<{ fspaths: string[]; tooSlow: number }> {
  const all = Promise.withResolvers<{ fspaths: string[]; tooSlow: number }>()
  let found: Found | undefined
  // Called when the index or how far the search is changed
  const check = () => {
    // Until there is an index
    if (!found?.paths) {
      found = search.find(options)
    }
    const { paths, content } = found
    if (paths && (!content || content.done)) {
      all.resolve({ fspaths: content?.matches ?? paths, tooSlow: content?.tooSlow ?? 0 })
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
