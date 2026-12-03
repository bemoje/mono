import type { FileImport } from './FileImport'

/**
 * An import where a file imports its own workspace by package name instead of by relative path: the import as
 * `getFileImports` gives it (`filepath` is absolute), and the relative specifier to put in place of its `specifier`,
 * at `specifierStart` to `specifierEnd`.
 */
export interface WorkspaceSelfImport extends FileImport {
  /** The relative module specifier to replace the package name with. */
  withValue: string
}
