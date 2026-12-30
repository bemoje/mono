import { LINT_CACHE_FILE } from './LINT_CACHE_FILE'
import type { LintCache } from './LintCache'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveWritable } from '../../repo/files/resolveWritable'

/** Writes the lint cache of devkit in the cache directory of ESLint. */
export function writeLintCache(cache: LintCache): void {
  fs.outputJsonSync(resolveWritable(getRepoRootDirpath(), LINT_CACHE_FILE), cache)
}
