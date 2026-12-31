import type { Config } from '../../config'
import type { LiveIndex } from './paths/LiveIndex'
import type { SearchOptions } from './SearchOptions'
import upath from 'upath'

/**
 * What to tell when the index holds nothing in the directory searched, as in one that the config does not have
 * indexed. Nothing when it holds a file there, or while there is no index.
 */
export function unindexedNotice(config: Config, index: LiveIndex, { cwd }: SearchOptions): string | undefined {
  // Every path of the directory: nothing else is asked for
  if (index.search({ cwd, absolute: true })?.length !== 0) {
    return undefined
  }
  const searched = upath.resolve(cwd ?? '.')
  return `Nothing is indexed in ${searched}. Search another directory with -c <dir>, in rootdirs of the config: ${config.rootdirs.join(', ')}`
}
