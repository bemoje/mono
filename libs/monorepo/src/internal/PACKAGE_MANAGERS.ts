import { PACKAGE_MANAGER_LOCKFILES } from '@bemoje/run/PACKAGE_MANAGER_LOCKFILES'
import type { PackageManager } from '../types/PackageManager'
import type { PackageManagerName } from '../types/PackageManagerName'
import type { ProgramCall } from '../types/ProgramCall'

/** A package manager with its arguments, as `run` starts it (its `packageManager` target) and as it is typed. */
function callOf(name: PackageManagerName, args: readonly string[]): ProgramCall {
  return { target: { packageManager: name }, args: [...args], typed: [name, ...args].join(' ') }
}

const dev = (isDev: boolean | undefined, flag: string) => (isDev ? [flag] : [])

const yarn: PackageManager = {
  name: 'yarn',
  lockfile: PACKAGE_MANAGER_LOCKFILES.yarn,
  workspaceRange: 'workspace:^',
  install: ({ frozen } = {}) => callOf('yarn', ['install', ...(frozen ? ['--immutable'] : [])]),
  clearCache: () => callOf('yarn', ['cache', 'clean']),
  inWorkspace: (workspace, args) => callOf('yarn', ['workspace', workspace, ...args]),
  inWorkspaces: (workspaces, args, { parallel } = {}) =>
    callOf('yarn', [
      'workspaces',
      'foreach',
      '--all',
      '--topological',
      '--verbose',
      ...(parallel ? ['--parallel', '--jobs', '10'] : []),
      ...workspaces.flatMap((workspace) => ['--include', workspace]),
      ...args,
    ]),
  add: (workspace, specs, { dev: isDev } = {}) =>
    callOf('yarn', ['workspace', workspace, 'add', ...specs, ...dev(isDev, '-D')]),
  remove: (workspace, names) => callOf('yarn', ['workspace', workspace, 'remove', ...names]),
}

const pnpm: PackageManager = {
  name: 'pnpm',
  lockfile: PACKAGE_MANAGER_LOCKFILES.pnpm,
  workspaceRange: 'workspace:^',
  install: ({ frozen } = {}) => callOf('pnpm', ['install', ...(frozen ? ['--frozen-lockfile'] : [])]),
  clearCache: () => callOf('pnpm', ['store', 'prune']),
  inWorkspace: (workspace, args) => callOf('pnpm', ['--filter', workspace, ...args]),
  // A recursive run of pnpm is in the order of the dependencies already
  inWorkspaces: (workspaces, args, { parallel } = {}) =>
    callOf('pnpm', [
      '--recursive',
      `--workspace-concurrency=${parallel ? 10 : 1}`,
      ...workspaces.flatMap((workspace) => ['--filter', workspace]),
      ...args,
    ]),
  add: (workspace, specs, { dev: isDev } = {}) =>
    callOf('pnpm', ['--filter', workspace, 'add', ...specs, ...dev(isDev, '--save-dev')]),
  remove: (workspace, names) => callOf('pnpm', ['--filter', workspace, 'remove', ...names]),
}

const npm: PackageManager = {
  name: 'npm',
  lockfile: PACKAGE_MANAGER_LOCKFILES.npm,
  // npm has no protocol for a workspace: any version is the one of the workspace, which it links
  workspaceRange: '*',
  install: ({ frozen } = {}) => callOf('npm', [frozen ? 'ci' : 'install']),
  clearCache: () => callOf('npm', ['cache', 'clean', '--force']),
  inWorkspace: (workspace, args) => callOf('npm', ['--workspace', workspace, ...args]),
  // npm runs them one at a time, in the order of the workspaces of the root package.json
  inWorkspaces: (workspaces, args) =>
    callOf('npm', [...workspaces.flatMap((workspace) => ['--workspace', workspace]), ...args]),
  add: (workspace, specs, { dev: isDev } = {}) =>
    callOf('npm', ['install', ...specs, '--workspace', workspace, ...dev(isDev, '--save-dev')]),
  remove: (workspace, names) => callOf('npm', ['uninstall', ...names, '--workspace', workspace]),
}

/** Each package manager that devkit can start, by its name (`PackageManager`). */
const PACKAGE_MANAGERS: Readonly<Record<PackageManagerName, PackageManager>> = { yarn, pnpm, npm }

export default PACKAGE_MANAGERS
