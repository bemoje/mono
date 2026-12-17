import { getRepoRootDirpath } from './getRepoRootDirpath'
import { runYarn } from '@bemoje/run/runYarn'

/** Typechecks the repo, `.vue` files included (`vue-tsc -p tsconfig.json --noEmit`), in the repo root. */
export async function typecheck() {
  return await runYarn(['vue-tsc', ...'-p tsconfig.json'.split(' '), '--noEmit'], {
    cwd: getRepoRootDirpath(),
    stderr: 'inherit',
    stdout: 'inherit',
  })
}
