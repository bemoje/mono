import type { ChangesetStatusRow } from './ChangesetStatusRow'
import type { SeenMarks } from './SeenMarks'
import { getSeenWhy } from './getSeenWhy'
import { hashOfFile } from '../../repo/files/hashOfFile'

/**
 * The marks of `changeset seen`: the marks there are, and for each named workspace a mark of what is uncovered of its
 * changed files (`getSeenWhy`), with the hash of each and why. `marked` says how many files each mark holds. All or
 * nothing: a workspace that does not need a changeset, or whose package.json or a carried lib changed too (a mark holds
 * files), is a refusal, and then nothing is to be written.
 *
 * @param input.rows - Of `getChangesetStatus`.
 */
export function createSeenMarks(input: {
  names: readonly string[]
  why: string
  rows: readonly ChangesetStatusRow[]
  marks: SeenMarks
}): { marks: SeenMarks; marked: string[]; refusals: string[] } {
  const { names, why, rows } = input
  const marks = { ...input.marks }
  const refusals: string[] = []
  const marked: string[] = []
  for (const name of names) {
    const row = rows.find((candidate) => {
      return candidate.name === name
    })
    if (row?.verdict !== 'NEEDS A CHANGESET') {
      refusals.push(`${name}: ${row ? row.verdict : 'nothing unreleased'}, nothing to mark`)
      continue
    }
    const { versionCommit, changedFiles, packageFields, bundled } = row.unreleased
    if (packageFields.length || bundled.length) {
      refusals.push(
        `${name}: package.json or a carried lib changed too, which a mark does not hold: write a changeset`
      )
      continue
    }
    const files = Object.fromEntries(
      changedFiles
        .filter((file) => {
          return !getSeenWhy([file], marks[name] ?? [], versionCommit, hashOfFile)
        })
        .map((file) => {
          return [file, hashOfFile(file)]
        })
    )
    marks[name] = [...(marks[name] ?? []), { since: versionCommit, files, why }]
    marked.push(`${name} (${Object.keys(files).length} file${Object.keys(files).length === 1 ? '' : 's'})`)
  }
  return { marks, marked, refusals }
}
