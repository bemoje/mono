import type { LiveIndex } from './paths/LiveIndex'
import type { SearchOptions } from './SearchOptions'
import upath from 'upath'

/**
 * What to tell when the index holds nothing in the directory searched, as in one that is not below what it
 * includes. Nothing when it holds a file there, or while there is no index.
 */
export function unindexedNotice(index: LiveIndex, { cwd }: SearchOptions): string | undefined {
  // Every path of the directory: nothing else is asked for
  if (index.search({ cwd, absolute: true })?.length !== 0) {
    return undefined
  }
  const searched = upath.resolve(cwd ?? '.')
  const includes = index.includes()
  // an index of an earlier shape does not say them
  const where = includes.length ? `, in the includes of the index: ${includes.join(', ')}` : '.'
  return `Nothing is indexed in ${searched}. Search another directory with -c <dir>${where}`
}
