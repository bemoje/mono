import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { CONFIG_HISTORY_MAX } from './constants'
import { Command } from '@bemoje/cli/Command'
import type { Static } from '@sinclair/typebox'
import type { TObject } from '@sinclair/typebox'
import { config } from '@bemoje/cli-config/config'
import { configFileOf } from '@bemoje/cli-config/configFileOf'
import { ownSettings } from './config'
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
        // the config of open-repo is made with its settings
        const settings = configFileOf(ctx.cmd).load() as Static<TObject<typeof ownSettings>>
        const { repoGlobs, ideLaunchCommand } = settings
        return openRepo(name, { repoGlobs, ideLaunchCommand }, ctx.logger)
      })
  })
  .use(
    config({
      filepath: CONFIG_FILEPATH,
      settings: ownSettings,
      history: { dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX },
    })
  )
