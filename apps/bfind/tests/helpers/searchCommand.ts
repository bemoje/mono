import { cli } from '../../src/cli'

/** The search command of bfind, its commands complete. The test keeps its app data in a temp directory. */
export function searchCommand(): typeof cli.commands.search {
  cli.renderHelp()
  return cli.commands.search
}
