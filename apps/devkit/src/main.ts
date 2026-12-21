import { applyColorRule } from '@bemoje/monorepo/applyColorRule'
import { cli } from './cli'
import { enterRepoRoot } from '@bemoje/monorepo/enterRepoRoot'
import { runCli } from '@bemoje/cli/runCli'

/**
 * The entry of devkit: runs its command line (cli.ts) in the repo root. Outside a repo it only shows its help and
 * version.
 */
async function main() {
  applyColorRule()
  // The commands read and write by paths from the repo root, so that is where they run, wherever in the repo devkit
  // is started
  const repoRoot = enterRepoRoot()
  const argv = process.argv.slice(2)
  // the action of an option (--help, --version) needs no repo
  if (!repoRoot && !cli.parseArgv(argv).optionAction) {
    console.error(
      `devkit works on a monorepo: there is no package.json with "workspaces" in ${process.cwd()} or in a directory above it.`
    )
    process.exitCode = 1
    return
  }
  return await runCli(cli, { argv })
}

void main()
