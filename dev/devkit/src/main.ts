import repo from '../../../repo.config.ts'
import { applyColorRule } from './lib/applyColorRule'
import { checkToolDirectories } from './repo/files/checkToolDirectories'
import { cli } from './cli'
import { enterRepoRoot } from './lib/enterRepoRoot'
import { runCli } from '@bemoje/cli/runCli'
import { toError } from '@bemoje/fn/toError'

// The entry of devkit: runs its command line in the repo root. Outside a repo
// it only shows its help and version.
async function main() {
  applyColorRule()
  // The commands read and write by paths from the repo root, so that is where
  // they run, wherever in the repo devkit is started
  const repoRoot = enterRepoRoot()
  const argv = process.argv.slice(2)
  // the action of an option (--help, --version) needs no repo
  if (!repoRoot && !cli.parseArgv(argv).optionAction) {
    console.error(
      `devkit works on a monorepo: there is no ${repo.root.packageJson} with "workspaces" in ${process.cwd()} or in a directory above it.`
    )
    process.exitCode = 1
    return
  }
  if (repoRoot) {
    try {
      checkToolDirectories(repoRoot)
    } catch (error) {
      console.error(toError(error).message)
      process.exitCode = 1
      return
    }
  }
  return await runCli(cli, { argv })
}

void main()
