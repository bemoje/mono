import { PACKAGE_MANAGER_LOCKFILES } from '@bemoje/run/PACKAGE_MANAGER_LOCKFILES'
import type { PackageManager } from './types/PackageManager'
import type { PackageManagerName } from './types/PackageManagerName'
import type { ProgramCall } from './types/ProgramCall'
import { parseYarnLockfilePeers } from './internal/parseYarnLockfilePeers'

/** A package manager with its arguments, as its function of `@bemoje/run` starts it and as it is typed. */
function callOf(name: PackageManagerName, args: readonly string[]): ProgramCall {
  return { packageManager: name, args: [...args], typed: [name, ...args].join(' ') }
}

// npm sets its age gate in days
const MINUTES_OF_A_DAY = 1440

const dev = (isDev: boolean | undefined, flag: string) => {
  return isDev ? [flag] : []
}

const yarn: PackageManager = {
  name: 'yarn',
  lockfile: PACKAGE_MANAGER_LOCKFILES.yarn,
  workspaceRange: 'workspace:^',
  install: ({ frozen } = {}) => {
    return callOf('yarn', ['install', ...(frozen ? ['--immutable'] : [])])
  },
  clearCache: () => {
    return callOf('yarn', ['cache', 'clean'])
  },
  inWorkspace: (workspace, args) => {
    return callOf('yarn', ['workspace', workspace, ...args])
  },
  inWorkspaces: (workspaces, args, { parallel } = {}) => {
    return callOf('yarn', [
      'workspaces',
      'foreach',
      '--all',
      '--topological',
      '--verbose',
      ...(parallel ? ['--parallel', '--jobs', '10'] : []),
      ...workspaces.flatMap((workspace) => {
        return ['--include', workspace]
      }),
      ...args,
    ])
  },
  add: (workspace, specs, { dev: isDev } = {}) => {
    return callOf('yarn', ['workspace', workspace, 'add', ...specs, ...dev(isDev, '-D')])
  },
  remove: (workspace, names) => {
    return callOf('yarn', ['workspace', workspace, 'remove', ...names])
  },
  ageGate: () => {
    return callOf('yarn', ['config', 'get', 'npmMinimalAgeGate'])
  },
  ageGateUnitMinutes: 1,
  constraints: ({ fix } = {}) => {
    return callOf('yarn', ['constraints', ...(fix ? ['--fix'] : [])])
  },
  lockedPeers: parseYarnLockfilePeers,
}

const pnpm: PackageManager = {
  name: 'pnpm',
  lockfile: PACKAGE_MANAGER_LOCKFILES.pnpm,
  workspaceRange: 'workspace:^',
  install: ({ frozen } = {}) => {
    return callOf('pnpm', ['install', ...(frozen ? ['--frozen-lockfile'] : [])])
  },
  clearCache: () => {
    return callOf('pnpm', ['store', 'prune'])
  },
  inWorkspace: (workspace, args) => {
    return callOf('pnpm', ['--filter', workspace, ...args])
  },
  // A recursive run of pnpm is in the order of the dependencies already
  inWorkspaces: (workspaces, args, { parallel } = {}) => {
    return callOf('pnpm', [
      '--recursive',
      `--workspace-concurrency=${parallel ? 10 : 1}`,
      ...workspaces.flatMap((workspace) => {
        return ['--filter', workspace]
      }),
      ...args,
    ])
  },
  add: (workspace, specs, { dev: isDev } = {}) => {
    return callOf('pnpm', ['--filter', workspace, 'add', ...specs, ...dev(isDev, '--save-dev')])
  },
  remove: (workspace, names) => {
    return callOf('pnpm', ['--filter', workspace, 'remove', ...names])
  },
  ageGate: () => {
    return callOf('pnpm', ['config', 'get', 'minimumReleaseAge'])
  },
  ageGateUnitMinutes: 1,
  constraints: () => {
    return
  },
  lockedPeers: () => {
    return
  },
}

const npm: PackageManager = {
  name: 'npm',
  lockfile: PACKAGE_MANAGER_LOCKFILES.npm,
  // npm has no protocol for a workspace: any version is the one of the workspace, which it links
  workspaceRange: '*',
  install: ({ frozen } = {}) => {
    return callOf('npm', [frozen ? 'ci' : 'install'])
  },
  clearCache: () => {
    return callOf('npm', ['cache', 'clean', '--force'])
  },
  inWorkspace: (workspace, args) => {
    return callOf('npm', ['--workspace', workspace, ...args])
  },
  // npm runs them one at a time, in the order of the workspaces of the root package.json
  inWorkspaces: (workspaces, args) => {
    return callOf('npm', [
      ...workspaces.flatMap((workspace) => {
        return ['--workspace', workspace]
      }),
      ...args,
    ])
  },
  add: (workspace, specs, { dev: isDev } = {}) => {
    return callOf('npm', ['install', ...specs, '--workspace', workspace, ...dev(isDev, '--save-dev')])
  },
  remove: (workspace, names) => {
    return callOf('npm', ['uninstall', ...names, '--workspace', workspace])
  },
  ageGate: () => {
    return callOf('npm', ['config', 'get', 'min-release-age'])
  },
  ageGateUnitMinutes: MINUTES_OF_A_DAY,
  constraints: () => {
    return
  },
  lockedPeers: () => {
    return
  },
}

/** Each package manager that devkit can start, by its name (`PackageManager`). */
export const PACKAGE_MANAGERS: Readonly<Record<PackageManagerName, PackageManager>> = { yarn, pnpm, npm }
