import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { createSeenMarks } from '../lib/changeset/createSeenMarks'
import { failRun } from '../lib/failRun'
import { getRepoChangesetStatus } from '../lib/changeset/getRepoChangesetStatus'
import { indentLines } from '../lib/changeset/indentLines'
import { pruneSeenMarks } from '../lib/changeset/pruneSeenMarks'
import { readSeenMarks } from '../lib/changeset/readSeenMarks'
import { selectWorkspaces } from '../repo/workspaces/selectWorkspaces'
import { toError } from '@bemoje/object/toError'
import { writeSeenMarks } from '../lib/changeset/writeSeenMarks'

/**
 * `changeset seen`, step 3 for a change that alters nothing: marks what is uncovered of the files of the selected
 * workspaces as seen, with why (`createSeenMarks`). All or nothing: one refusal, and nothing is marked.
 */
export async function changesetSeenAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['changeset']['commands']['seen']>): Promise<void> {
  const [selectors] = args
  const why = opts.why.trim()
  if (!why || why.includes('\n')) {
    failRun(logger, '--why is one line: why the change alters nothing that is built or published.')
    return
  }
  let names: string[]
  try {
    names = selectWorkspaces(selectors).map((ws) => {
      return ws.name
    })
  } catch (error) {
    failRun(logger, toError(error).message)
    return
  }
  const { rows, releasedAt } = getRepoChangesetStatus()
  const { marks, marked, refusals } = createSeenMarks({ names, why, rows, marks: readSeenMarks() })
  if (refusals.length) {
    failRun(logger, `Nothing marked.\n${indentLines(refusals)}`)
    return
  }
  writeSeenMarks(pruneSeenMarks(marks, releasedAt, []))
  logger.log(`Marked as seen, because: ${why}\n${indentLines(marked)}`)
}
