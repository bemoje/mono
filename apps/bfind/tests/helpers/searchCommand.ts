import type { ICommand } from '@bemoje/cli/ICommand'
import { cli } from '../../src/cli'

/** The search command of bfind, its commands complete. The test keeps its app data in a temp directory. */
export function searchCommand(): ICommand {
  cli.renderHelp()
  return cli.commands.search
}
