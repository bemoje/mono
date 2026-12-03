import type { ProgramCall } from './ProgramCall'

/** The package managers that devkit can start. */
export type PackageManagerName = 'yarn' | 'pnpm' | 'npm'

/**
 * How one package manager is started for each thing the kit asks of it: the program and the arguments, never run here.
 * The launchers (`runScript`, `runPackage`, `runInstall`) and the commands of devkit ask for an intent, and the package
 * manager of the repo (`getPackageManager`) says how it is done, so that no caller names yarn, pnpm or npm.
 *
 * This interface is used to enforce the Adapter design pattern: each package manager is one implementation of it, and
 * what differs between them (the words, the flags, how the program itself is started) stays in that implementation.
 */
export interface PackageManager {
  /** Which one it is. */
  readonly name: PackageManagerName
  /** The lock file it writes in the root of a repo, by which a repo without a `packageManager` field is known. */
  readonly lockfile: string
  /** The version range by which a workspace depends on another workspace of the repo. */
  readonly workspaceRange: string
  /** A script of the package.json of the folder it runs in, with the arguments given after it. */
  script(name: string, args?: readonly string[]): ProgramCall
  /**
   * A package that is not installed, fetched for the run: its bin of the given name, by default the one named as the
   * package without its scope.
   */
  package(spec: string, args?: readonly string[], bin?: string): ProgramCall
  /**
   * Installs what the package.json files ask for. Frozen: from the lock file as it is, failing when the package.json
   * files ask for something else.
   */
  install(options?: { frozen?: boolean }): ProgramCall
  /** Empties its cache of downloaded packages. */
  clearCache(): ProgramCall
  /** Its own command (`add x`, `run test`), in one workspace, by its package name. */
  inWorkspace(workspace: string, args: readonly string[]): ProgramCall
  /**
   * Its own command in each of the workspaces, by their package names: each after those it depends on where the package
   * manager orders them, one at a time, or with `parallel` up to 10 at a time where it can.
   */
  inWorkspaces(
    workspaces: readonly string[],
    args: readonly string[],
    options?: { parallel?: boolean }
  ): ProgramCall
  /** Adds packages (`name@range`) to the dependencies of a workspace, or with `dev` to its devDependencies. */
  add(workspace: string, specs: readonly string[], options?: { dev?: boolean }): ProgramCall
  /** Removes packages from the dependencies and devDependencies of a workspace. */
  remove(workspace: string, names: readonly string[]): ProgramCall
}
