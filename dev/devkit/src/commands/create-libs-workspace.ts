import repo from '../../../../repo.config.ts'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getPackageManager } from '../repo/packages/getPackageManager'
import { renderFilesOfNewLib } from '../lib/scaffold/renderFilesOfNewLib'
import { runInstall } from '../repo/packages/runInstall'
import { writeFilesOfNewLib } from '../lib/scaffold/writeFilesOfNewLib'

/** `dk create-libs-workspace <workspace>`: creates a new library in the libs directory, named by the argument. */
export async function createLibsWorkspaceAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['create-libs-workspace']>): Promise<void> {
  const [workspaceName] = args
  const { dryRun, quiet, silent, debug } = opts
  logger.info(`Creating workspace: ${workspaceName}`)
  const { name, files } = renderFilesOfNewLib(workspaceName)

  // A dry run says what it would write into each file, and writes nothing
  if (!dryRun) {
    await writeFilesOfNewLib(files)
  } else if (!quiet && !silent) {
    for (const [filepath, content] of files) {
      logger.info(`dryRun. Not written: ${filepath}`)
      logger.log(content)
    }
  }
  logger.info(
    `${name} is private: it is not built and not published. To publish it, take "private" out of its ${repo.workspace.packageJson}.`
  )

  // The new lib is a workspace of the repo once it is installed: one install of
  // the repo, in its root
  if (dryRun) {
    if (debug || (!quiet && !silent)) {
      logger.info(`dryRun. Not run: ${getPackageManager().install().typed}`)
    }
    return
  }
  const stdio = debug ? 'inherit' : silent ? 'ignore' : quiet ? 'pipe' : 'inherit'
  await runInstall({ stdio })
}
