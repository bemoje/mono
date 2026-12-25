import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { isTagged } from '@bemoje/tags/isTagged'
import { loadRepoGlobs } from '@bemoje/monorepo/loadRepoGlobs'
import { printReport } from '../lib/report/printReport'
import { renderColumns } from '../lib/report/renderColumns'
import upath from 'upath'

/**
 * `dk report tags <file...>`: prints the tags of each file, a path from the repo root, one line each. A file need not be
 * there: the tags are asked of its path. With `--json`, an object of each file and its tags.
 */
export async function reportTagsAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['tags']>): Promise<void> {
  const [files] = args
  const globs = await loadRepoGlobs()
  for (const { message } of globs.problems) {
    logger.warn(message)
  }
  const { tags } = globs.tags
  const byFile = Object.fromEntries(
    files.map((file) => {
      const path = upath.normalize(file)
      return [
        path,
        tags.names.filter((name) => {
          return isTagged(tags, path, name)
        }),
      ]
    })
  )
  printReport(logger, {
    data: byFile,
    isJson: opts.json,
    toText: (byFile) => {
      return renderColumns(
        Object.entries(byFile).map(([file, names]) => {
          return [file, names.join(' ') || '(no tag)']
        }),
        { indent: '' }
      ).join('\n')
    },
  })
}
