import { forwardToYarn } from './runYarn.mjs'
import { toWorkspaceName } from './toWorkspaceName.mjs'

const [name, ...args] = process.argv.slice(2)

if (!name) {
  console.error('Usage: yarn ws <workspace> <command> [...args]')
  process.exit(1)
}

forwardToYarn(['workspace', toWorkspaceName(name), ...args])
