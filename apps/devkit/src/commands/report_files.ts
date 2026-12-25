import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { loadRepoGlobs } from '@bemoje/monorepo/loadRepoGlobs'
import { loadRepoIndex } from '@bemoje/monorepo/loadRepoIndex'
import { parseTagQuery } from '@bemoje/tags/parseTagQuery'
import { printReport } from '../lib/report/printReport'

/**
 * `dk report files <query...>`: prints the files of the repo that a query of tags selects, one a line: each word a tag
 * or `!tag`, and words joined by `+` the files of any of them (`parseTagQuery`), so nothing needs quotes. A name that
 * is no tag is a warning, and selects nothing. With `--json`, the list as JSON.
 */
export async function reportFilesAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['files']>): Promise<void> {
  const [words] = args
  const index = await loadRepoIndex()
  const { query, problems } = parseTagQuery(words, index.tags.names)
  for (const problem of [
    ...(await loadRepoGlobs()).problems.map(({ message }) => {
      return message
    }),
    ...problems,
  ]) {
    logger.warn(problem)
  }
  printReport(logger, {
    data: filesTagged(index, ...query),
    isJson: opts.json,
    toText: (files) => {
      return files.join('\n')
    },
  })
}
