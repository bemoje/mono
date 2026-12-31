import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import repo from '../../../../../repo.config.ts'
import { runYarn } from '@bemoje/run/runYarn'

/** Typechecks each project that the repo config names, with the checker it names, in the repo root. */
export async function typecheckRepo(): Promise<void> {
  const { checker, projects } = repo.tools.typescript
  for (const project of projects) {
    await runYarn([checker, '-p', project, '--noEmit'], {
      cwd: getRepoRootDirpath(),
      stderr: 'inherit',
      stdout: 'inherit',
    })
  }
}
