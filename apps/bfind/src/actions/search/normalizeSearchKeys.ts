import type { Config } from '../../config'
import { normalizeKeys } from '../../util/normalizeKeys'
import upath from 'upath'

/** Also normalizes the keys in place, as paths with forward slashes. */
export function normalizeSearchKeys(config: Config, keys: string[]): Set<string> {
  keys.forEach((key, i) => (keys[i] = upath.normalizeTrim(key)))
  const isDir = !upath.basename(keys.at(-1)!).includes('.')
  return normalizeKeys(config, keys.join(' '), isDir)
}
