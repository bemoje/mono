import { cli } from './cli'
import { enterRepoRoot } from './lib/enterRepoRoot'

/**
 * The entry of devkit: runs its command line (cli.ts) in the repo root. Outside a repo it only shows its help and
 * version.
 */
async function main() {
  // The commands read and write by paths from the repo root, so that is where they run, wherever in the repo devkit
  // is started
  const repoRoot = enterRepoRoot()
  const parsed = cli.parseArgv(process.argv.slice(2))
  const hookNames = new Set(parsed.hooks.map((hook) => hook.name))
  const showsHelpOrVersion = hookNames.has('help') || hookNames.has('version')
  const worksOnTheRepo = parsed.path.length > 0 || hookNames.has('interactive')
  if (!repoRoot && worksOnTheRepo && !showsHelpOrVersion) {
    console.error(
      `devkit works on a monorepo: there is no package.json with "workspaces" in ${process.cwd()} or in a directory above it.`
    )
    process.exitCode = 1
    return
  }
  return await parsed.execute()
}

void main()
