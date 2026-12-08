import type { Config } from '../../config'
import { normalizeKeys } from '../../util/normalizeKeys'
import { normalizePathSep } from '../../util/normalizePathSep'

/** Also normalizes the path separators of the keys in place. */
export function normalizeSearchKeys(config: Config, keys: string[]): Set<string> {
  keys.forEach((key, i) => (keys[i] = normalizePathSep(key)))
  const isDir = !keys.at(-1)!.split('/').at(-1)!.includes('.')
  return normalizeKeys(config, keys.join(' '), isDir)
}
