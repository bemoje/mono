import { getLocalImportClosure } from '@bemoje/monorepo/getLocalImportClosure'

// The commands that build a workspace
const BUILD_COMMANDS = ['apps/devkit/src/commands/build_lib.ts', 'apps/devkit/src/commands/build_app.ts']

/**
 * The files of the repo that the build commands load when they run, as paths from the repo root: the commands
 * themselves and what they import, however deep, types apart. It follows from their imports, so it cannot drift from
 * what they do.
 *
 * @param root - The repo root.
 */
export function getBuildCommandFiles(root: string): string[] {
  return getLocalImportClosure(BUILD_COMMANDS, root)
}

/**
 * What every build reads besides the workspace and the workspaces it depends on, as paths from the repo root: the
 * files of the build commands, the root tsconfig files, and what decides which version of a package is installed.
 *
 * @param root - The repo root.
 */
export function getBuildSharedInputs(root: string): string[] {
  return [
    ...getBuildCommandFiles(root),
    'package.json',
    'tsconfig.json',
    'tsconfig.paths.json',
    'yarn.lock',
    '.yarnrc.yml',
  ]
}
