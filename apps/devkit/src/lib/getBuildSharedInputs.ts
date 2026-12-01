/**
 * What every build reads besides the workspace and the workspaces it depends on, as paths from the repo root: the
 * build commands and the lib they are written with, the root tsconfig files, and what decides which version of a
 * package is installed.
 */
export function getBuildSharedInputs(): string[] {
  return [
    'apps/devkit/src/commands/build_lib.ts',
    'apps/devkit/src/commands/build_app.ts',
    'apps/devkit/src/lib/getBuildSharedInputs.ts',
    'libs/monorepo/src',
    'package.json',
    'tsconfig.json',
    'tsconfig.paths.json',
    'yarn.lock',
    '.yarnrc.yml',
  ]
}
