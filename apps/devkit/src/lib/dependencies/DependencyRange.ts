import type { DependencyField } from '../../repo/workspaces/DependencyField'

/** The range by which a workspace depends on a package, in one field of its package.json. */
export type DependencyRange = {
  /** The package name of the workspace, the root included. */
  readonly workspace: string
  readonly field: Exclude<DependencyField, 'peerDependencies'>
  readonly name: string
  readonly range: string
}
