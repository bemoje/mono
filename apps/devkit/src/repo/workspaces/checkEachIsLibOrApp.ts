import type { Workspace } from './Workspace'

/**
 * Checks, before anything is done, that each of the workspaces is a lib or an app: only those are built and published.
 *
 * @param done - What is not done to one that is neither, for the message.
 * @throws {Error} If one is neither: the message names each.
 */
export function checkEachIsLibOrApp(workspaces: readonly Workspace[], done: 'built' | 'published'): void {
  const problems = workspaces
    .filter((workspace) => {
      return !workspace.kind
    })
    .map((workspace) => {
      return `${workspace.path} is neither a lib nor an app: it is not ${done}`
    })
  if (problems.length) {
    throw new Error(problems.join('\n'))
  }
}
