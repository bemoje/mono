import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { Command } from '@bemoje/cli/Command'
import { configCommand } from '@bemoje/cli-config/configCommand'
import { configFile } from './config'
import { openRepo } from './actions/open/openRepo'
import pkg from '../package.json' with { type: 'json' }

/** The command line of open-repo. */
export const cli = new Command('open-repo')
  .setVersion(pkg.version, { short: 'v' })
  .setSummary(pkg.description)
  .setDescription(
    'The repos are the directories that the globs of the config match (open-repo config edit).',
    'The word open may be left out: "orepo mono" is "orepo open mono".'
  )
  .addOption('-D, --debug', {
    description: 'Show the stack trace of an error.',
  })
  .addCommand('open', (cmd) => {
    return cmd
      .setSummary('Open a repo in the editor: at once when the name picks one, else in a prompt.')
      .addArgument('[name]', { description: 'The name of the repo, or a part of it.' })
      .setAction((name, _opts, ctx) => {
        return openRepo(name, ctx.logger)
      })
  })
  .addCommand(
    'config',
    configCommand(configFile, { filepath: CONFIG_FILEPATH, historyDirpath: CONFIG_HISTORY_DIRPATH })
  )
