import type { LockedPeer } from './LockedPeer'
import type { PackageManagerName } from './PackageManagerName'
import type { ProgramCall } from './ProgramCall'

/**
 * What one package manager is given for each thing the kit asks of it: its arguments, never run here, as a function of
 * its own starts it. An install and the commands of devkit ask for an intent, and the package manager of the repo says
 * how it is done, so that no caller names yarn, pnpm or npm. A script and a package that is not installed have
 * functions of their own to run them.
 *
 * This interface is used to enforce the Adapter design pattern: each package manager is one implementation of it, and
 * what differs between them (the words, the flags) stays in that implementation.
 */
export interface PackageManager {
  /** Which one it is. */
  readonly name: PackageManagerName
  /** The lock file it writes in the root of a repo, by which a repo whose package.json names none is known. */
  readonly lockfile: string
  /** The version range by which a workspace depends on another workspace of the repo. */
  readonly workspaceRange: string
  /**
   * Installs what the package.json files ask for. Frozen: from the lock file as it is, failing when the package.json
   * files ask for something else. Checking the cache: what it holds is fetched again and compared, where the package
   * manager has a way to.
   */
  install(options?: { frozen?: boolean; checkCache?: boolean }): ProgramCall
  /** Empties its cache of downloaded packages. */
  clearCache(): ProgramCall
  /** Its own command (`add x`, `run test`), in one workspace, by its package name. */
  inWorkspace(workspace: string, args: readonly string[]): ProgramCall
  /**
   * Its own command in each of the workspaces, by their package names: each after those it depends on where the package
   * manager orders them, one at a time, or in parallel up to 10 at a time where it can.
   */
  inWorkspaces(
    workspaces: readonly string[],
    args: readonly string[],
    options?: { parallel?: boolean }
  ): ProgramCall
  /** Adds packages (`name@range`) to the dependencies of a workspace, or to those for development. */
  add(workspace: string, specs: readonly string[], options?: { dev?: boolean }): ProgramCall
  /** Removes packages from the dependencies of a workspace, those for development too. */
  remove(workspace: string, names: readonly string[]): ProgramCall
  /**
   * Prints its age gate: it installs no version younger than that, in a unit of its own. No number when none is set.
   */
  ageGate(): ProgramCall
  /** The minutes of one unit of the age gate it prints. */
  readonly ageGateUnitMinutes: number
  /**
   * Checks the rules of the repo over its package.json files, failing when one is broken. Asked to fix, it writes what
   * it can, and fails for what is left. None when it has no such check.
   */
  constraints(options?: { fix?: boolean }): ProgramCall | undefined
  /**
   * The peer dependencies that the packages in the text of its lock file declare, a workspace of the repo left out. None
   * when it cannot read its lock file.
   */
  lockedPeers(lockfile: string): readonly LockedPeer[] | undefined
}
