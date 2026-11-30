import { MonoRepo } from '../MonoRepo'

/**
 * Retrieves all import statements from TypeScript source files across all workspaces in the monorepo.
 */
export function getAllImports(repo: MonoRepo) {
  return repo.workspaces.flatMap((ws) =>
    ws.tsFiles.filter((ts) => ts.isSourceFile).flatMap((ts) => ts.tsCode.imports.flat())
  )
}
