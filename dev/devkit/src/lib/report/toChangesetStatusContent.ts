import type { ChangesetStatus } from '../changeset/ChangesetStatus'
import type { ReportContent } from './ReportContent'
import type { ReportRow } from './ReportRow'
import { describeChangesetDetail } from '../changeset/describeChangesetDetail'
import { describeChangesetFiles } from '../changeset/describeChangesetFiles'
import { describeUnchanged } from '../changeset/describeUnchanged'

/**
 * The changeset status as rows: each workspace of its table, then, with no version, what else it says: a name in a
 * changeset that cannot be applied, a file that every build reads and that changed, a setting that could not be read.
 */
export function toChangesetStatusContent(status: ChangesetStatus): ReportContent {
  return {
    rows: [
      ...status.rows.map((row) => {
        const { name, version, verdict } = row
        return { name, version: version || null, verdict, why: describeChangesetDetail(row) }
      }),
      ...rowsBesideWorkspaces(status),
    ],
    note: describeUnchanged(status.unchanged),
  }
}

function rowsBesideWorkspaces({ privateNamed, unknownNamed, shared, problems }: ChangesetStatus): ReportRow[] {
  const beside = (name: string, verdict: string, why: string) => {
    return { name, version: null, verdict, why }
  }
  const ofNamed = (verdict: string, named: Readonly<ChangesetStatus['privateNamed']>) => {
    return named.map(({ name, changesets }) => {
      return beside(name, verdict, describeChangesetFiles(changesets))
    })
  }
  const since = shared?.commit.slice(0, 7)
  return [
    ...ofNamed('PRIVATE IN A CHANGESET', privateNamed),
    ...ofNamed('UNKNOWN IN A CHANGESET', unknownNamed),
    ...(shared?.changed ?? []).map((file) => {
      return beside(file, 'counted for no workspace', `changed since ${since}, and every build reads it`)
    }),
    ...problems.map(({ file, message }) => {
      return beside(file, 'not read', message)
    }),
  ]
}
