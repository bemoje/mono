import type { ChangesetStatus } from './ChangesetStatus'
import { describeChangesetStatusRow } from './describeChangesetStatusRow'
import { describeVersionBlockers } from './describeVersionBlockers'
import { indentLines } from './indentLines'

/**
 * The table of `changeset status` (`getChangesetStatus`) to print: a warning for what could not be read of the build
 * settings (left out, as the build leaves it out), and the lines, one piece of text each. `changeset version` may not
 * run when there is a blocker (`describeVersionBlockers`).
 */
export function describeChangesetStatus(status: ChangesetStatus): {
  warnings: string[]
  lines: string[]
  isVersionAllowed: boolean
} {
  const { rows, unchanged, shared, problems } = status
  const blockers = describeVersionBlockers(status)
  const lines = [
    ...rows.map(describeChangesetStatusRow),
    `\n${unchanged} more published workspace${unchanged === 1 ? ' has' : 's have'} nothing unreleased.`,
    ...(shared ? [describeShared(shared)] : []),
    ...blockers,
  ]
  return {
    warnings: problems.map((problem) => {
      return `warning: ${problem.message}`
    }),
    lines,
    isVersionAllowed: !blockers.length,
  }
}

function describeShared({ commit, changed }: NonNullable<ChangesetStatus['shared']>): string {
  const short = commit.slice(0, 7)
  return `\nChanged since the last release (${short}) and counted for no workspace:\n${indentLines(changed)}\nEvery build reads these, so the table cannot tell which packages such a change alters. Where it alters what is\nbuilt, the workspaces it alters need a changeset. To see the change: git diff ${short} -- <file>`
}
