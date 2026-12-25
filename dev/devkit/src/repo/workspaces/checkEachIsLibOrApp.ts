import type { Workspace } from './Workspace'

/**
 * Checks, before anything is done, that each of the workspaces is a lib or an app (`builtKind`): only those are built
 * and published. A dev workspace runs from its source.
 *
 * @param done - What is not done to one that is neither, for the message.
 * @throws {Error} If one is neither: the message names each.
 */
export function checkEachIsLibOrApp(workspaces: readonly Workspace[], done: 'built' | 'published'): void {
  const problems = workspaces
    .filter((workspace) => {
      return !workspace.builtKind
    })
    .map((workspace) => {
      const what =
        workspace.kind === 'dev' ? 'a dev workspace, which runs from its source' : 'neither a lib nor an app'
      return `${workspace.path} is ${what}: it is not ${done}`
    })
  if (problems.length) {
    throw new Error(problems.join('\n'))
  }
}
