import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { CONFIG_HISTORY_MAX } from './constants'
import { Command } from '@bemoje/cli/Command'
import { completion } from '@bemoje/cli/completion'
import { config } from '@bemoje/cli-config/config'
import { env } from '@bemoje/cli/env'
import { readLaunchCommand } from './actions/open/readLaunchCommand'
import pkg from '../package.json' with { type: 'json' }
import { upgradeConfig } from './upgradeConfig'

/** The command line of open-repo. What opens a repo is loaded as it runs: a Tab of the shell waits for none of it. */
export const cli = new Command('open-repo')
  .setVersion(pkg.version, { short: 'v' })
  // its other bin, which Tab completes too
  .setAliases('orepo')
  .setSummary(pkg.description)
  .setDescription(
    'The repos are the directories that the --repo-globs of open match, set in the config: open-repo config edit.',
    'The word open may be left out: "orepo mono" is "orepo open mono".'
  )
  .addOption('-D, --debug', {
    description: 'Show the stack trace of an error.',
  })
  // A variable of each option: before the config, so that it is asked first
  .use(env({ prefix: 'OPEN_REPO' }))
  .use(
    config({
      filepath: CONFIG_FILEPATH,
      history: { dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX },
      defaults: true,
      upgrade: upgradeConfig,
    })
  )
  .use(completion())
  .addCommand('open', (cmd) => {
    return cmd
      .setSummary('Open a repo in the editor: at once when the name picks one, else in a prompt.')
      .addArgument('[name]', { description: 'The name of the repo, or a part of it.' })
      .addOption('--repo-globs <globs...>', {
        required: false,
        description:
          'Globs of the repo directories, such as ~/repos/*: every directory they match is a repo. ~ at the start is the home directory. It takes every word after it: write it last.',
      })
      .addOption('--ide-launch-command <command>', {
        description:
          'The command that opens a repo, which gets the directory as its last argument. It may have arguments (code -n), and quotes around a path with spaces.',
        defaultValue: 'code',
        assertSourceValue: (value) => {
          readLaunchCommand(value as string)
        },
      })
      .setAction(async (name, opts, ctx) => {
        const { openRepo } = await import('./actions/open/openRepo')
        return openRepo(name, opts, ctx.logger)
      })
  })
  .setDefaultCommand('open')
