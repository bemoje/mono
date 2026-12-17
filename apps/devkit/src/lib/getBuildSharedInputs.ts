import repo from '../../../../repo.config.ts'
import { findWorkspaceContaining } from '@bemoje/monorepo/findWorkspaceContaining'
import fs from 'fs-extra'
import { getLocalImportClosure } from '@bemoje/monorepo/getLocalImportClosure'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import ts from 'typescript'
import upath from 'upath'

// The commands that build a workspace
const BUILD_COMMANDS = ['apps/devkit/src/commands/build_lib.ts', 'apps/devkit/src/commands/build_app.ts']

/**
 * The files of the repo that the build commands load when they run, as paths from the repo root: the commands
 * themselves and what they import, however deep, types apart. It follows from their imports, so it cannot drift from
 * what they do.
 */
export function getBuildCommandFiles(): string[] {
  return getLocalImportClosure(BUILD_COMMANDS)
}

/**
 * The config files outside the workspaces that the builds read, as paths from the repo root, sorted: what the
 * tsconfig.json of each lib and app extends, however deep, and what the tsup config of each lib imports.
 * It follows from those files, so it is what they say: in this repo the tsconfig.json and
 * tsconfig.paths.json of the root, and the tsup.config.ts that every lib spreads. A config that is extended by
 * the name of a package is not followed: which version of it is installed is decided by the lockfile.
 */
export function getBuildRootConfigs(): string[] {
  const built = getWorkspaces().filter((ws) => {
    return ws.kind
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
  const tsupConfigs = getLocalImportClosure(
    built.map((ws) => {
      return ws.absolute(upath.join(ws.path, repo.workspace.tsupConfig))
    })
  )
  const root = getRepoRootDirpath()
  return [
    ...new Set([
      ...[...found].map((file) => {
        return upath.relative(root, file)
      }),
      ...tsupConfigs,
    ]),
  ]
    .filter((file) => {
      return !findWorkspaceContaining(file)
    })
    .sort()
}

/**
 * What every build reads besides the workspace and the workspaces it depends on, as paths from the repo root: the
 * files of the build commands, the config files outside the workspaces (`getBuildRootConfigs`), and what decides which
 * version of a package is installed.
 */
export function getBuildSharedInputs(): string[] {
  return [
    ...getBuildCommandFiles(),
    ...getBuildRootConfigs(),
    repo.paths.packageJson,
    repo.paths.lockfile,
    repo.paths.yarnrc,
  ]
}
