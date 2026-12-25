import type { Workspace } from '../workspaces/Workspace'

/**
 * Something that the entry file of a workspace exports.
 */
export interface WorkspaceExport {
  /** The workspace whose entry file exports it. */
  workspace: Workspace
  /** The name it is exported by. A default export is named 'default'. */
  name: string
  /** What it is. A name that is both a value and a type is named after the value. */
  kind: 'function' | 'class' | 'enum' | 'variable' | 'namespace' | 'interface' | 'type'
  /** Whether it is a type and nothing else, so that it is not there when the code runs. */
  isTypeOnly: boolean
  /** Absolute path of the file that declares it, with forward slashes. */
  filepath: string
}
