import repo from '../../../../../repo.config.ts'
import type { ChangesetStatusRow } from './ChangesetStatusRow'
import type { SeenMarks } from './SeenMarks'
import { getSeenWhy } from './getSeenWhy'
import { hashOfFile } from '../../repo/files/hashOfFile'

/**
 * The marks of `changeset seen`: the marks there are, and for each named workspace a mark of what is uncovered of its
 * changed files, with the hash of each and why, and how many files each mark holds. All or nothing: a workspace that
 * does not need a changeset, or whose package.json or a carried lib changed too (a mark holds files), is a refusal, and
 * then nothing is to be written.
 */
export function createSeenMarks(input: {
  names: readonly string[]
  why: string
  /** The changeset status of the workspaces. */
  rows: readonly ChangesetStatusRow[]
  marks: SeenMarks
}): { marks: SeenMarks; marked: string[]; refusals: string[] } {
  const { names, why, rows } = input
  const marks = new Map(Object.entries(input.marks))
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
        `${name}: ${repo.workspace.packageJson} or a carried lib changed too, which a mark does not hold: write a changeset`
      )
      continue
    }
    const marksBefore = marks.get(name) ?? []
    const files = Object.fromEntries(
      changedFiles
        .filter((file) => {
          return !getSeenWhy([file], marksBefore, versionCommit, hashOfFile)
        })
        .map((file) => {
          return [file, hashOfFile(file)]
        })
    )
    marks.set(name, [...marksBefore, { since: versionCommit, files, why }])
    marked.push(`${name} (${Object.keys(files).length} file${Object.keys(files).length === 1 ? '' : 's'})`)
  }
  return { marks: Object.fromEntries(marks), marked, refusals }
}
