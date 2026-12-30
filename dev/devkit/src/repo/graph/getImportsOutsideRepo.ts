import repo from '../../../../../repo.config.ts'
import type { DependencyGraph } from './DependencyGraph'
import { IsPlayground } from '../workspaces/IsPlayground'
import { hasExtnamePrefix } from '../files/hasExtnamePrefix'

const ABOVE_ROOT = '../'

/**
 * The imports that lead to no file of the repo: to one above its root, or to none. TypeScript, node and vitest look for
 * a package in every directory above a file, so in a git worktree inside the main checkout they find there what the
 * worktree no longer has: a lib, or a subpath of one. The playground and the temp files are left out, as the typecheck
 * leaves them out.
 */
export function getImportsOutsideRepo(graph: DependencyGraph): { file: string; specifier: string }[] {
  const isPlayground = IsPlayground()
  return [...graph.modules.values()]
    .filter(({ path, workspace }) => {
      return (
        !path.startsWith(ABOVE_ROOT) &&
        !hasExtnamePrefix(path, repo.extnamePrefixes.temp) &&
        !(workspace && isPlayground(workspace))
      )
    })
    .flatMap(({ path, dependencies }) => {
      return dependencies
        .filter(({ kind, resolved }) => {
          return kind === 'unresolved' || resolved.startsWith(ABOVE_ROOT)
        })
        .map(({ specifier }) => {
          return { file: path, specifier }
        })
    })
}
