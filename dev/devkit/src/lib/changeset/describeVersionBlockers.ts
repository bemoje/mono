import type { ChangesetStatus } from './ChangesetStatus'
import { indentLines } from './indentLines'

/**
 * Why `changeset version` may not run, one text for each reason, with what to do: a DOUBLE BUMP, and a changeset that
 * names a private or unknown workspace. Empty when it may.
 */
export function describeVersionBlockers({
  rows,
  privateNamed,
  unknownNamed,
}: Pick<ChangesetStatus, 'rows' | 'privateNamed' | 'unknownNamed'>): string[] {
  const isDoubleBump = rows.some((row) => {
    return row.verdict === 'DOUBLE BUMP'
  })
  return [
    ...(isDoubleBump
      ? [
          '\nDOUBLE BUMP: `changeset version` would bump these once more. Take the package out of the changeset it is named\nin (delete the file if that leaves it empty), or set its version back and let the changeset bump it.',
        ]
      : []),
    ...describeNamed(
      'PRIVATE IN A CHANGESET: a private workspace gets none, `changeset version` never applies it.',
      privateNamed,
      'Take the package out of the changeset (delete the file if that leaves it empty).'
    ),
    ...describeNamed(
      'UNKNOWN IN A CHANGESET: no workspace has that name, `changeset version` throws on it.',
      unknownNamed,
      'Correct the name, or take it out of the changeset (delete the file if that leaves it empty).'
    ),
  ]
}

// What a changeset names that `changeset version` cannot apply: the file and
// the name, then what to do
function describeNamed(headline: string, named: Readonly<ChangesetStatus['privateNamed']>, fix: string): string[] {
  if (!named.length) {
    return []
  }
  const lines = named.flatMap(({ name, changesets }) => {
    return changesets.map((cs) => {
      return `${cs.file} names ${name}`
    })
  })
  return [`\n${headline}\n${indentLines(lines)}\n${fix}`]
}
