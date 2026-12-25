import { exitCodeOfRun } from '@bemoje/monorepo/exitCodeOfRun'
import { runChangesetCli } from './runChangesetCli'

/** Runs the changesets CLI (`runChangesetCli`) on the terminal of this process, and gives its exit code. */
export async function runChangesetCliOnTerminal(args: readonly string[] = []): Promise<number> {
  return exitCodeOfRun(await runChangesetCli(args, { stdio: 'inherit', reject: false }))
}
