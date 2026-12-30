import type { ImportedDependencies } from './ImportedDependencies'

/**
 * What a walk of the imports from some entry points finds.
 */
export interface ImportsRecursivelyResult {
  /** Every file that is reached from the entry points, in the order of discovery. Relative to the repo root. */
  filepaths: string[]
  /** What all the reached files depend on, including the files in other workspaces. */
  recursive: ImportedDependencies
  /** What the reached files in the workspace of the entry points depend on. */
  local: ImportedDependencies
}
