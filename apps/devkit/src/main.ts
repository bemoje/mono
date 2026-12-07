import { cli } from './cli'
import { enterRepoRoot } from './lib/enterRepoRoot'

/** The entry of devkit: runs its command line (cli.ts) in the repo root. */
async function main() {
  // The commands read and write by paths from the repo root, so that is where they run, wherever in the repo devkit
  // is started
  enterRepoRoot()
  const parsed = cli.parseArgv(process.argv.slice(2))
  return await parsed.execute()
}

void main()
