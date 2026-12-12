import type { Config } from '../config'
import { FILE_TYPES } from '../FILE_TYPES'

/**
 * The file types by name, each with globs of the file name: those of ripgrep (`FILE_TYPES`), with the `types` of the
 * config added, or in place of one of the same name, which `[]` removes.
 */
export function getFileTypes(config: Pick<Config, 'types'>): Record<string, readonly string[]> {
  const types = Object.entries({ ...FILE_TYPES, ...config.types }).filter(([, globs]) => {
    return globs.length
  })
  return Object.fromEntries(
    types.sort(([a], [b]) => {
      return a < b ? -1 : 1
    })
  )
}
