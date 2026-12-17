import { getRepoRootDirpath } from './getRepoRootDirpath'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/** Lints the repo with eslint, fixing what it can, with its cache, in the repo root. */
export async function eslint() {
  return await runNpmBin(
    'eslint',
    [...'--cache --cache-strategy content --cache-location .cache/eslint/.eslintcache'.split(' '), '--fix'],
    { cwd: getRepoRootDirpath(), stderr: 'inherit', stdout: 'inherit' }
  )
}
