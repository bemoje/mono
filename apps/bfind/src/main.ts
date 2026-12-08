import { Command } from '@bemoje/cli/Command'
import { buildIndex } from './actions/buildIndex/buildIndex'
import colors from 'ansi-colors'
import { configFile } from './config'
import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { parseSearchInput } from './actions/search/parseSearchInput'
import pkg from '../package.json' with { type: 'json' }
import { runProgram } from '@bemoje/run/runProgram'
import { search } from './actions/search/search'

const cli = new Command('bfind')
  .setVersion(pkg.version)
  .setSummary('Fast (instantaneous) file search anywhere in your system.')
  .setDescription(
    'The paths of the files are indexed (bfind index), not their contents: those are searched as they are read.',
    'Regex ignore patterns are configurable in the JSON config file (bfind config).'
  )
  .addOption('-D, --debug', { description: 'Show the stack trace of an error.' })

  // An error shows only its message, unless --debug
  .use(async (ctx, next) => {
    try {
      await next()
    } catch (error) {
      if (ctx.opts.debug) {
        throw error
      }
      console.error(colors.red(error instanceof Error ? error.message : String(error)))
      process.exitCode = 1
    }
  })

  .addCommand('search', (cmd) =>
    cmd
      .addAliases('s')
      .setSummary('Search files, in a prompt that searches as you type: the options fill in what it starts with.')
      .setDescription(
        'Examples:',
        '  bfind search                      Open the prompt.',
        "  bfind search src index.ts         Open it with 'src index.ts' typed.",
        "  bfind search index.ts -f useMemo  ... and with 'useMemo' in them.",
        '  bfind search -f useMemo -p src    -p adds path terms after other options.'
      )
      .addArgument('[terms...]', { description: 'Search terms that each must match file path.' })
      .addOption('-p, --path [terms...]', {
        description: 'More search terms of the path, after other options. Combined with the arguments.',
      })
      .addOption('-f, --file [terms...]', {
        description: 'Search terms that each must match file content.',
      })
      .addOption('-c, --cwd', { description: 'Search only the current working directory.' })
      .addOption('-R, --relative', {
        description: 'Search only the current working directory, and show the paths relative to it.',
      })
      .addOption('-e, --ext [exts...]', {
        description: 'Search only files with these extensions, eg. ts json, or ts|json. All when not given.',
      })
      .setAction(async (_terms, _opts, ctx) => {
        // The command line as it was written is what the prompt starts with, and what is typed is read the same way.
        // Without the options of bfind itself (--debug), which are no options of the prompt.
        const options = ctx.cmd.options.filter((option) => !option.builtin)
        const others = getCommandOptions(ctx.cmd).filter((option) => !options.includes(option))
        const words = ctx.argv.filter(
          (word) => !others.some((o) => word === `--${o.long}` || word === `-${o.short}`)
        )
        await search(words.length ? `${words.join(' ')} ` : '', (typed) => parseSearchInput(options, typed))
      })
  )

  .addCommand('index', (cmd) =>
    cmd
      .addAliases('i')
      .setSummary(
        'Update the search index of the filesystem: scan and index all configured directories and files.'
      )
      .setAction(buildIndex)
  )

  .addCommand('config', (cmd) =>
    cmd
      .addAliases('c')
      .setSummary('Edit the config file in a text editor.')
      .addOption('--path', { description: 'Print the path to the config file and exit.' })
      .addOption('-R, --reset', { description: 'Reset config to defaults.' })
      .setAction(async (opts) => {
        if (opts.path) {
          console.log(configFile.filepath)
          return
        }

        if (opts.reset) {
          configFile.reset()
        } else {
          configFile.load()
        }

        const [program, ...args] = defaultOpenInEditorCommand().split(' ')
        await runProgram(program, [...args, configFile.filepath], { stdio: 'inherit' })
      })
  )

void cli.parseArgv(process.argv.slice(2)).execute()
