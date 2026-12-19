import type { ChangesetStatusRow } from './ChangesetStatusRow'
import type { ConfigProblem } from './ConfigProblem'

/** What `getChangesetStatus` returns. */
export interface ChangesetStatus {
  /** By verdict, in the order of ChangesetVerdict, then by name. */
  rows: ChangesetStatusRow[]
  /** How many published workspaces have nothing unreleased. */
  unchanged: number
  /**
   * What every build reads that changed since the last release, which is the commit that last changed the version of
   * any workspace: no workspace is listed for it. Undefined when nothing did.
   */
  shared?: { commit: string; changed: string[] }
  /** The commit of the last release of every published workspace, by name ('' when it has none). */
  releasedAt: Record<string, string>
  /** What could not be read of the build settings of the published workspaces, left out (Workspace.buildOptions). */
  problems: ConfigProblem[]
}
