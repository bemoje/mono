import type { PackageManagerName } from './PackageManagerName'

/** A command of a package manager, with its arguments, and the same as a person types it, to print. */
export type ProgramCall = {
  /** The package manager that is started. */
  readonly packageManager: PackageManagerName
  /** Its arguments, each as it reaches the package manager. */
  readonly args: readonly string[]
  /** As a person types it, to print. Never run: words with spaces in it are not quoted. */
  readonly typed: string
}
