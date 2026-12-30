import { LINT_CACHE_FILE } from './LINT_CACHE_FILE'
import type { LintCache } from './LintCache'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import upath from 'upath'

/** Writes the lint cache of devkit in the cache folder of ESLint. */
export function writeLintCache(cache: LintCache): void {
  fs.outputJsonSync(upath.join(getRepoRootDirpath(), LINT_CACHE_FILE), cache)
}
