import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { exampleFilesOfRepo } from '../lib/examples/exampleFilesOfRepo'
import { expandGlobs } from '../repo/files/expandGlobs'
import { forEachAsync } from '@bemoje/iter/forEachAsync'
import fs from 'fs-extra'
import { getExamplesDependentOnChangesSinceBaseCommit } from '../lib/examples/getExamplesDependentOnChangesSinceBaseCommit'
import { getRepoRootDirpath } from '../repo/workspaces/getRepoRootDirpath'
import { linkExample } from '../lib/examples/linkExample'
import { readExample } from '../lib/examples/readExample'
import repo from '../../../../repo.config.ts'
import { resolveRemovable } from '../repo/files/resolveRemovable'
import { runExample } from '../lib/examples/runExample'
import { toError } from '@bemoje/fn/toError'

const CONCURRENT_EXAMPLES = 15

/**
 * Links each chosen example from what it shows, runs it, and says whether it
 * worked.
 *
 * @throws When one failed, or none was found to run.
 */
export async function runExamplesAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['run-examples']>): Promise<void> {
  const globs = args.flat()
  const files = await chooseExamples(globs, { isSincePush: Boolean(opts.sincePush) })
  if (files.length === 0 && opts.sincePush && globs.length === 0) {
    logger.log('No example is reached by the changes.')
    return
  }
  if (files.length === 0) {
    throw new CheckFailedError(`No example file matches: ${globs.join(' ') || 'the repo has none'}`)
  }

  const removeDir = async () => {
    return await fs.remove(resolveRemovable(getRepoRootDirpath(), repo.root.exampleRuns))
  }

  await removeDir()
  const failed: string[] = []
  const linkAndRun = async (file: string) => {
    try {
      const example = await readExample(file)
      if (await linkExample(example)) {
        logger.log(`${example.source}: linked to its example`)
      }
      const printed = await runExample(example, repo.root.exampleRuns)
      if (opts.verbose) {
        logger.log(`✅ ${file}`)
        if (printed) {
          logger.log(printed)
        }
      }
    } catch (error) {
      failed.push(file)
      logger.error(`❌ ${file}\n${toError(error).message}`)
    }
  }
  await forEachAsync(files, linkAndRun, { concurrency: CONCURRENT_EXAMPLES })
  logger.log(`✅ ${files.length - failed.length} of ${files.length} example(s) succeeded`)
  if (failed.length) {
    throw new CheckFailedError(`${failed.length} of ${files.length} example(s) failed`)
  }
}

async function chooseExamples(
  globs: readonly string[],
  { isSincePush }: { isSincePush: boolean }
): Promise<string[]> {
  const files = isSincePush ? await getExamplesDependentOnChangesSinceBaseCommit() : await exampleFilesOfRepo()
  if (globs.length === 0) {
    return files
  }
  const named = new Set(await expandGlobs(globs, { root: getRepoRootDirpath() }))
  return files.filter((file) => {
    return named.has(file)
  })
}
