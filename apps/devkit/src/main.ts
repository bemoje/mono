import { enterRepoRoot } from './lib/enterRepoRoot'

// The commands read and write by paths from the repo root, so that is where they run, wherever in the repo devkit is
// started. Outside a repo there is no root: devkit then only shows its help.
const repoRoot = enterRepoRoot()

/** The entry of devkit: loads its command line (cli.ts) once it is in the repo root, and runs it. */
async function main() {
  await (await import('./cli')).runCli(repoRoot)
}

void main()
