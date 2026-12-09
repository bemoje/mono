import type { Config } from '../../config'
import type { SearchOptions } from './SearchOptions'
import { createSearch } from './createSearch'
import { openLiveIndex } from './paths/openLiveIndex'
import { searchesTooMuch } from './createSearch'

/**
 * Searches once, without the prompt, and prints the paths found, a line each, for a pipe: all of them, once the
 * contents (`-f`) are searched. When there is no index yet, it waits for it to be built. The exit code is 1 when
 * nothing is found, as of grep.
 */
export async function printSearch(config: Config, o: SearchOptions): Promise<void> {
  if (searchesTooMuch(o)) {
    throw new Error('Give a search term of two characters or more, or another option to search by.')
  }
  let found: ReturnType<typeof search.find> | undefined
  let finish: (error?: Error) => void = () => {}
  const done = new Promise<void>((resolve, reject) => {
    finish = (error) => (error ? reject(error) : resolve())
  })
  const check = () => {
    // Until there is an index
    if (!found?.paths) {
      found = search.find(o)
    }
    if (found.paths && (!found.content || found.content.done)) {
      finish()
    } else if (!found.paths && index.failed()) {
      finish(new Error(index.status()))
    }
  }
  const index = openLiveIndex(config, check)
  const search = createSearch(index, check)
  check()
  if (!found?.paths) {
    console.error('Building the index: the search starts when it is done...')
  }
  try {
    await done
  } finally {
    index.close()
    search.stop()
  }
  const paths = found!.content?.matches ?? found!.paths!
  for (const fspath of paths) {
    console.log(fspath)
  }
  if (!paths.length) {
    process.exitCode = 1
  }
}
