import type { ChangesetNaming } from './ChangesetNaming'

/** Changesets by their files, each with the bump it gives. */
export function describeChangesetFiles(namings: readonly ChangesetNaming[]): string {
  return namings
    .map((cs) => {
      return `${cs.file} (${cs.bump})`
    })
    .join(', ')
}
