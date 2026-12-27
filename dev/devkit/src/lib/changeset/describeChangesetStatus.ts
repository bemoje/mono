import type { ChangesetStatus } from './ChangesetStatus'
import type { ChangesetStatusRow } from './ChangesetStatusRow'
import { indentLines } from './indentLines'

/**
 * The table of `changeset status` (`getChangesetStatus`) to print: a warning for what could not be read of the build
 * settings (left out, as the build leaves it out), and the lines, one piece of text each. `changeset version` may not
 * run on a DOUBLE BUMP or a changeset that names a private or unknown workspace.
 */
export function describeChangesetStatus(status: ChangesetStatus): {
  warnings: string[]
  lines: string[]
  isVersionAllowed: boolean
} {
  const { rows, unchanged, shared, problems, privateNamed, unknownNamed } = status
  const isDoubleBump = rows.some((row) => {
    return row.verdict === 'DOUBLE BUMP'
  })
  const lines = [
    ...rows.map((row) => {
      return `${row.name.padEnd(22)} ${row.version.padEnd(7)} ${row.verdict.padEnd(19)} ${detailOf(row)}`
    }),
    `\n${unchanged} more published workspace${unchanged === 1 ? ' has' : 's have'} nothing unreleased.`,
    ...(shared ? [describeShared(shared)] : []),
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
  return {
    warnings: problems.map((problem) => {
      return `warning: ${problem.message}`
    }),
    lines,
    isVersionAllowed: !isDoubleBump && !privateNamed.length && !unknownNamed.length,
  }
}

/** The words that go with the verdict of a row */
function detailOf(row: ChangesetStatusRow): string {
  const files = (namings: ChangesetStatusRow['changesets']) => {
    return namings
      .map((cs) => {
        return `${cs.file} (${cs.bump})`
      })
      .join(', ')
  }
  const handBump = row.bumpedFrom === undefined ? '' : `${row.bumpedFrom} -> ${row.version}, not committed`
  switch (row.verdict) {
    case 'DOUBLE BUMP': {
      return `bumped by hand${handBump ? ` (${handBump})` : ''} and still named in ${files(row.bumpedAfter)}`
    }
    case 'ok: changeset': {
      return files(row.changesets)
    }
    case 'ok: bumped by hand': {
      return handBump
    }
    case 'ok: seen': {
      return row.seen ?? ''
    }
    default: {
      const { packageFields, bundled } = row.unreleased
      // Of a row that is bundleOnly, what changed of its own is covered by marks
      const { ownSrc, ownFiles } = row.bundleOnly ? { ownSrc: [], ownFiles: [] } : row.unreleased
      return [
        ownSrc.length ? `own src: ${ownSrc.length} file${ownSrc.length > 1 ? 's' : ''}` : '',
        ownFiles.length ? `own files: ${ownFiles.join(', ')}` : '',
        packageFields.length ? `package.json: ${packageFields.join(', ')}` : '',
        bundled.length
          ? `bundles ${bundled
              .map(({ lib, files, dependencies }) => {
                const what = [files || '', dependencies ? 'dependencies' : ''].filter(Boolean).join(', ')
                return `${lib.split('/').at(-1)} (${what})`
              })
              .join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join('; ')
    }
  }
}

function describeShared({ commit, changed }: NonNullable<ChangesetStatus['shared']>): string {
  const short = commit.slice(0, 7)
  return `\nChanged since the last release (${short}) and counted for no workspace:\n${indentLines(changed)}\nEvery build reads these, so the table cannot tell which packages such a change alters. Where it alters what is\nbuilt, the workspaces it alters need a changeset. To see the change: git diff ${short} -- <file>`
}

/** What a changeset names that `changeset version` cannot apply: the file and the name, then what to do. */
function describeNamed(headline: string, named: ChangesetStatus['privateNamed'], fix: string): string[] {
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
