import type { ChangesetStatusRow } from './ChangesetStatusRow'
import { describeChangesetDetail } from './describeChangesetDetail'

/** The line of a workspace in the table of `changeset status`: its name, version and verdict, and why. */
export function describeChangesetStatusRow(row: ChangesetStatusRow): string {
  return `${row.name.padEnd(22)} ${row.version.padEnd(7)} ${row.verdict.padEnd(19)} ${describeChangesetDetail(row)}`
}
