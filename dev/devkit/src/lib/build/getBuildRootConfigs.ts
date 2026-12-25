import repo from '../../../../../repo.config.ts'
import { findWorkspaceContaining } from '../../repo/workspaces/findWorkspaceContaining'
import fs from 'fs-extra'
import { getLocalImportClosure } from '../../repo/graph/getLocalImportClosure'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import ts from 'typescript'
import upath from 'upath'

/**
 * The config files that the builds read besides those of the workspace, as paths from the repo root, sorted: what the
 * tsconfig.json of each lib and app extends outside the workspaces, however deep, and what the tsup config of each lib
 * imports, a file of a workspace too. It follows from those files, so it is what they say: in this repo the
 * tsconfig.json and tsconfig.paths.json of the root, the tsup.config.ts that every lib spreads, and the esbuild plugin
 * it imports from devkit. A config that is extended by the name of a package is not followed: which version of
 * it is installed is decided by the lockfile.
 */
export function getBuildRootConfigs(): string[] {
  const built = getWorkspaces().filter((ws) => {
    return ws.builtKind
  })
  const found = new Set<string>()
  const followExtends = (tsconfig: string) => {
    if (found.has(tsconfig) || !fs.existsSync(tsconfig)) {
      return
    }
    found.add(tsconfig)
    const extended: unknown = ts.readConfigFile(tsconfig, ts.sys.readFile).config?.extends
    for (const specifier of [extended].flat()) {
      if (typeof specifier === 'string' && specifier.startsWith('.')) {
        const path = upath.resolve(upath.dirname(tsconfig), specifier)
        followExtends(fs.existsSync(path) || path.endsWith('.json') ? path : `${path}.json`)
      }
    }
  }
  for (const ws of built) {
    followExtends(ws.absolute(upath.join(ws.path, repo.workspace.tsconfig)))
  }
  const ownTsupConfigs = built.map((ws) => {
    return upath.join(ws.path, repo.workspace.tsupConfig)
  })
  const tsupImports = getLocalImportClosure(ownTsupConfigs).filter((file) => {
    return !ownTsupConfigs.includes(file)
  })
  const root = getRepoRootDirpath()
  const tsconfigs = [...found]
    .map((file) => {
      return upath.relative(root, file)
    })
    .filter((file) => {
      return !findWorkspaceContaining(file)
    })
  return [...new Set([...tsconfigs, ...tsupImports])].sort()
}
