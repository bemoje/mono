import repo from '../../../../../repo.config.ts'
import type { ChangesetStatusRow } from './ChangesetStatusRow'

/** The line of a workspace in the table of `changeset status`: its name, version and verdict, and why. */
export function describeChangesetStatusRow(row: ChangesetStatusRow): string {
  return `${row.name.padEnd(22)} ${row.version.padEnd(7)} ${row.verdict.padEnd(19)} ${detailOf(row)}`
}

// The words that go with the verdict of a row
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
      // Of a row that is for a changed lib alone, what changed of its own is
      // covered by marks
      const { ownSrc, ownExamples, ownFiles } = row.bundleOnly
        ? { ownSrc: [], ownExamples: [], ownFiles: [] }
        : row.unreleased
      return [
        countFiles('own src', ownSrc),
        countFiles('own examples', ownExamples),
        ownFiles.length ? `own files: ${ownFiles.join(', ')}` : '',
        packageFields.length ? `${repo.workspace.packageJson}: ${packageFields.join(', ')}` : '',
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

function countFiles(what: string, files: readonly string[]): string {
  return files.length ? `${what}: ${files.length} file${files.length > 1 ? 's' : ''}` : ''
}
