import type { PackageManager } from '../types/PackageManager'
import type { PackageManagerName } from '../types/PackageManagerName'
import type { ProgramCall } from '../types/ProgramCall'
import upath from 'upath'

/**
 * How a package manager itself is started with its arguments. Where corepack started this process (COREPACK_ROOT is set:
 * a script run by the yarn or pnpm of corepack), this node with the JavaScript file of corepack's package manager of
 * that name, the one the repo's `packageManager` field pins; otherwise the program of its name on the PATH (on Windows
 * a .cmd file, which the engine starts with each argument as it is). npm is not one corepack provides by default.
 */
function callOf(name: PackageManagerName, args: readonly string[]): ProgramCall {
  const { COREPACK_ROOT } = process.env
  const typed = [name, ...args].join(' ')
  return COREPACK_ROOT && name !== 'npm'
    ? { program: process.execPath, args: [upath.join(COREPACK_ROOT, 'dist', `${name}.js`), ...args], typed }
    : { program: name, args: [...args], typed }
}

const dev = (isDev: boolean | undefined, flag: string) => (isDev ? [flag] : [])

const yarn: PackageManager = {
  name: 'yarn',
  lockfile: 'yarn.lock',
  workspaceRange: 'workspace:^',
  script: (name, args = []) => callOf('yarn', ['run', name, ...args]),
  // -q: what it prints while it fetches the package is left out
  package: (spec, args = [], bin = binNameOf(spec)) => callOf('yarn', ['dlx', '-q', '-p', spec, bin, ...args]),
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
  lockfile: 'pnpm-lock.yaml',
  workspaceRange: 'workspace:^',
  // pnpm hands every word after the name of the script to the script
  script: (name, args = []) => callOf('pnpm', ['run', name, ...args]),
  package: (spec, args = [], bin = binNameOf(spec)) => callOf('pnpm', [`--package=${spec}`, 'dlx', bin, ...args]),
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
  lockfile: 'package-lock.json',
  // npm has no protocol for a workspace: any version is the one of the workspace, which it links
  workspaceRange: '*',
  // Without `--`, npm takes a flag meant for the script as its own
  script: (name, args = []) => callOf('npm', ['run', name, ...(args.length ? ['--', ...args] : [])]),
  package: (spec, args = [], bin = binNameOf(spec)) =>
    callOf('npm', ['exec', '--yes', `--package=${spec}`, '--', bin, ...args]),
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

/** The bin of a package that is named as the package, without its scope and its version: `@scope/cli@1` is `cli`. */
function binNameOf(spec: string): string {
  return spec.replace(/^(@[^/]+\/)?([^@]+).*$/, '$2')
}

/** Each package manager that devkit can start, by its name (`PackageManager`). */
const PACKAGE_MANAGERS: Readonly<Record<PackageManagerName, PackageManager>> = { yarn, pnpm, npm }

export default PACKAGE_MANAGERS
