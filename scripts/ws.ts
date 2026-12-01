import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { runYarn } from '@bemoje/monorepo/runYarn'
import { toWorkspaceName } from '@bemoje/monorepo/toWorkspaceName'

const [name, ...args] = process.argv.slice(2)

if (!name) {
  console.error('Usage: yarn ws <workspace> <command> [...args]')
  process.exit(1)
}

process.exitCode = runYarn(['workspace', toWorkspaceName(name, getWorkspaces()), ...args])
