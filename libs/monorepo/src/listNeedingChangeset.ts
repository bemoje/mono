import type { ChangesetStatus } from './types/ChangesetStatus'
import type { ChangesetStatusRow } from './types/ChangesetStatusRow'

/**
 * The names of the workspaces that `getChangesetStatus` marks NEEDS A CHANGESET, apart by why: their own code or
 * dependencies changed, or only a lib they carry did.
 */
export function listNeedingChangeset({ rows }: Pick<ChangesetStatus, 'rows'>): {
  changed: string[]
  bundleOnly: string[]
} {
  const needing = rows.filter((row) => {
    return row.verdict === 'NEEDS A CHANGESET'
  })
  return {
    changed: namesOf(
      needing.filter((row) => {
        return !row.bundleOnly
      })
    ),
    bundleOnly: namesOf(
      needing.filter((row) => {
        return row.bundleOnly
      })
    ),
  }
}

function namesOf(rows: readonly ChangesetStatusRow[]): string[] {
  return rows.map((row) => {
    return row.name
  })
}
