import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

/** The main checkout of the repo, whichever worktree this runs in. */
export function findMainCheckout(): string {
  const { stdout } = runProgramSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  return upath.dirname(upath.toUnix(String(stdout).trim()))
}
