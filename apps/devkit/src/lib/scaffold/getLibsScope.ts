import { getLibWorkspaces } from '../../repo/workspaces/getLibWorkspaces'

/**
 * The npm scope that the libs of the repo are published under, e.g. '@bemoje'.
 *
 * @throws {Error} If the libs do not all have one and the same scope.
 */
export function getLibsScope(): string {
  const scopes = new Set(
    getLibWorkspaces().map((workspace) => {
      return workspace.name.startsWith('@') ? workspace.name.split('/')[0] : ''
    })
  )
  const [scope] = scopes
  if (scopes.size !== 1 || !scope) {
    throw new Error(`The libs do not share one npm scope, so a new lib cannot be named after it: ${[...scopes]}`)
  }
  return scope
}
