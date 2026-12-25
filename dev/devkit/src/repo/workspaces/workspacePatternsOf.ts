/**
 * The 'workspaces' patterns of a package.json: the list itself, or its 'packages' when it is the object that yarn 1
 * also allows (`{ packages, nohoist }`). Empty when the package.json has none.
 */
export function workspacePatternsOf(packageJson: { workspaces?: unknown } | null | undefined): string[] {
  const workspaces = packageJson?.workspaces
  const patterns = Array.isArray(workspaces)
    ? workspaces
    : (workspaces as { packages?: unknown } | undefined)?.packages
  return Array.isArray(patterns)
    ? patterns.filter((pattern) => {
        return typeof pattern === 'string' && pattern !== ''
      })
    : []
}
