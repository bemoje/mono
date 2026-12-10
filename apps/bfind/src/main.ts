import { Command } from '@bemoje/cli/Command'
import { buildIndex } from './actions/buildIndex/buildIndex'
import colors from 'ansi-colors'
import { configFile } from './config'
import { editConfig } from './actions/config/editConfig'
import { formatOptionsHelp } from './actions/search/prompt/formatOptionsHelp'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { interactiveSearch } from './actions/search/prompt/interactiveSearch'
import { isOptionWord } from './util/isOptionWord'
import { parseSearchInput } from './actions/search/prompt/parseSearchInput'
import pkg from '../package.json' with { type: 'json' }
import { printConfigHistory } from './actions/config/printConfigHistory'
import { printConfigPaths } from './actions/config/printConfigPaths'
import { printFileTypes } from './actions/config/printFileTypes'
import { printSearch } from './actions/search/printSearch'
import { readSearchHistory } from './actions/search/prompt/searchHistory'
import { resetConfig } from './actions/config/resetConfig'
import { restoreConfig } from './actions/config/restoreConfig'
import { splitWords } from './util/splitWords'
import { writeImplicitValues } from './actions/search/prompt/writeImplicitValues'

const cli = new Command('bfind')
  .setVersion(pkg.version)
  .setSummary('Fast (instantaneous) file search anywhere in your system.')
  .setDescription(
    'The paths of the files are indexed, not their contents: those are searched as they are read.',
    'A search keeps the index up to date: it builds it anew in the background when it is outdated.',
    'What is ignored, by regexes and globs, is configurable in the JSON config file (bfind config edit).'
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
        '',
        'Examples:',
        `  ${colors.green('bfind s')}                      # Open the prompt.`,
        `  ${colors.green('bfind s src index.ts')}         # Open it with 'src index.ts' typed.`,
        `  ${colors.green('bfind s index.ts -f useMemo')}  # ... and with 'useMemo' in them.`,
        `  ${colors.green('bfind s -f useMemo -p src')}    # -p adds path terms after other options.`,
        `  ${colors.green("bfind s -g 'src/**/*.ts'")}     # Files whose path matches the glob.`,
        `  ${colors.green('bfind s -l')}                   # Open it with what was searched last.`
      )
      .addArgument('[terms...]', { description: 'Search terms that each must match file path.' })
      .addOption('-p, --path [terms...]', {
        description: 'More search terms of the path, after other options. Combined with the arguments.',
      })
      .addOption('-g, --glob [pattern]', {
        description:
          'A glob the path must match: below the directory searched (-c), at any depth unless absolute.',
      })
      .addOption('-f, --file [terms...]', {
        description: 'Search terms that each must match file content.',
      })
      .addOption('-c, --cwd [dir]', {
        description: 'Search only this directory: the current working directory when none is given.',
        implicitValue: '.',
      })
      .addOption('-R, --relative', {
        description:
          'Show the paths relative to the current working directory, and search only it unless -c gives another.',
      })
      .addOption('-e, --ext [exts...]', {
        description: 'Search only files with these extensions, eg. ts json, or ts|json. All when not given.',
      })
      .addOption('-t, --type [types...]', {
        description: 'Search only files of these types, eg. ts css, or ts|css: bfind config types lists them.',
      })
      .addOption('-l, --last', {
        description: 'Start with what was searched last typed, and what else is given after it.',
      })
      .addOption('-I, --no-interactive', {
        description: 'Print the paths found, a line each, without the prompt: for a pipe. Exit code 1 when none.',
      })
      .setAction(async (_terms, _opts, ctx) => {
        // The command line as it was written is what the prompt starts with, and what is typed is read the same way.
        // Without the options of bfind itself (--debug), --last and --no-interactive, which are no options of the prompt.
        const options = ctx.cmd.options.filter((option) => {
          return !option.builtin && option.name !== 'last' && option.name !== 'noInteractive'
        })
        const others = getCommandOptions(ctx.cmd).filter((option) => !options.includes(option))
        const written = ctx.argv.filter((word) => !others.some((option) => isOptionWord(word, option)))
        const last = ctx.opts.last ? readSearchHistory().at(-1) : undefined
        const input = [last, ...writeImplicitValues(written, options)].filter(Boolean).join(' ')
        const config = configFile.load()
        if (ctx.opts.noInteractive) {
          return await printSearch(config, parseSearchInput(options, splitWords(input)))
        }
        await interactiveSearch(
          config,
          input && `${input} `,
          (typed) => parseSearchInput(options, typed),
          (width) => formatOptionsHelp(ctx.cmd, options, width)
        )
      })
  )

  .addCommand('index', (cmd) =>
    cmd
      .addAliases('i')
      .setSummary('Build the search index anew, now: scan all configured directories. A search does so by itself.')
      .setAction(buildIndex)
  )

  .addCommand('config', (cmd) =>
    cmd
      .addAliases('c')
      .setSummary('The config file: edit it, see where it is, go back to an earlier one.')
      .addCommand('edit', (sub) =>
        sub
          .addAliases('e')

          .setSummary('Edit the config file in a text editor.')
          .setAction(editConfig)
      )
      .addCommand('path', (sub) =>
        sub
          .addAliases('p')
          .setSummary('Print the path of the config file.')
          .setAction(() => console.log(configFile.filepath))
      )
      .addCommand('paths', (sub) =>
        sub
          .addAliases('ps')
          .setSummary(
            'Print what is in the folder of the config file: what each is, its size and when it changed.'
          )
          .setAction(printConfigPaths)
      )
      .addCommand('types', (sub) =>
        sub
          .addAliases('t')
          .setSummary('Print the file types that -t and ignoreTypes know, each with globs of the file name.')
          .setAction(printFileTypes)
      )
      .addCommand('history', (sub) =>
        sub
          .addAliases('h')
          .setSummary('Print where the copies of earlier configs are, and the newest of them.')
          .setAction(printConfigHistory)
      )
      .addCommand('restore', (sub) =>
        sub
          .addAliases('r')
          .setSummary(
            'Replace the config with a file, such as a copy in the history. The current one is kept as a copy.'
          )
          .addArgument('<file>', { description: 'The path of the file, or the name of a copy in the history.' })
          .addOption('-y, --yes', { description: 'Do not ask before replacing the config.' })
          .setAction(restoreConfig)
      )
      .addCommand('reset', (sub) =>
        sub
          .addAliases('R')
          .setSummary('Reset the config to the defaults. The current one is kept as a copy.')
          .addOption('-y, --yes', { description: 'Do not ask before resetting the config.' })
          .setAction(resetConfig)
      )
  )

void cli.parseArgv(process.argv.slice(2)).execute()
