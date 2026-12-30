import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getReportedTags } from '../lib/report/getReportedTags'
import { getTagsOfFiles } from '../lib/report/getTagsOfFiles'
import { loadRepoGlobs } from '../repo/config/loadRepoGlobs'
import { printReport } from '../lib/report/printReport'
import { renderReportedTags } from '../lib/report/renderReportedTags'
import { renderTagsOfFiles } from '../lib/report/renderTagsOfFiles'

/**
 * `dk report tags [files...]`: prints every tag with its globs and number of files, or, given files, paths from the
 * repo root, the tags of each. With `--json`, `{ tags, placeholders }`, or an object of each file and its tags.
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
  if (files?.length) {
    const data = getTagsOfFiles(globs.tags.tags, files)
    printReport(logger, { data, isJson: opts.json, toText: renderTagsOfFiles })
    return
  }
  printReport(logger, { data: await getReportedTags(), isJson: opts.json, toText: renderReportedTags })
}
