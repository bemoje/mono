import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { exitCodeOfRun } from '../repo/run/exitCodeOfRun'
import { runInstall } from '../repo/packages/runInstall'

/** `dk install`: installs what the package.json files ask for, by the package manager of the repo. */
export async function installAction({ opts }: RunContextOf<DevkitCommands['install']>): Promise<void> {
  const result = await runInstall({ checkCache: Boolean(opts.checkCache), stdio: 'inherit', reject: false })
  process.exitCode = exitCodeOfRun(result)
}
