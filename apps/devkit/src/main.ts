import { enterRepoRoot } from './lib/enterRepoRoot'
import { findRawCommand } from './rawCommands'

// The commands read and write by paths from the repo root, so that is where they run, wherever in the repo devkit is
// started. Outside a repo there is no root: devkit then only shows its help.
const repoRoot = enterRepoRoot()

/**
 * The entry of devkit. It loads as little as it can: a raw command (a workspace runner) is run from here, and only
 * another command loads the command line of devkit (cli.ts), which takes most of a second to load.
 */
async function main() {
  const [name, ...words] = process.argv.slice(2)
  const raw = repoRoot ? findRawCommand(name, words) : undefined
  if (raw) {
    await raw.run(words)
    return
  }
  await (await import('./cli')).runCli(repoRoot)
}

void main()
