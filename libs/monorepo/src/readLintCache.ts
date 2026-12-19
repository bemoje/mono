import { LINT_CACHE_FILE } from './LINT_CACHE_FILE'
import type { LintCache } from './types/LintCache'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { toError } from '@bemoje/object/toError'
import upath from 'upath'

/**
 * The cache of `eslint`: an empty one when the file is not there, is no JSON or holds no stamps, so that every file is
 * linted.
 */
export function readLintCache(): LintCache {
  const path = upath.join(getRepoRootDirpath(), LINT_CACHE_FILE)
  const empty: LintCache = { stamps: {} }
  if (!fs.existsSync(path)) {
    return empty
  }
  try {
    const cache = fs.readJsonSync(path) as Partial<LintCache> | null
    return cache?.stamps instanceof Object ? (cache as LintCache) : empty
  } catch (error) {
    if (error instanceof SyntaxError) {
      return empty
    }
    throw toError(error)
  }
}
