import { Command } from '@bemoje/cli/Command'
import { buildIndex } from './actions/buildIndex/buildIndex'
import colors from 'ansi-colors'
import { configFile } from './config'
import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { isEqual } from 'es-toolkit'
import pkg from '../package.json' with { type: 'json' }
import { runProgram } from '@bemoje/run/runProgram'
import { search } from './actions/search/search'

const cli = new Command('bfind')
  .setVersion(pkg.version)
  .setSummary('Fast (instantaneous) file search anywhere in your system.')
  .setDescription(
    'Directories are highlighted in cyan color in the search results.',
    'The search results are sorted by their last modified date.',
    'Regex ignore patterns are configurable in the JSON config file (bfind config).',
    'Contents of files are not indexed/searchable - only the paths to the files.'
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
      .setSummary('Search the filesystem.')
      .setDescription(
        'Examples:',
        "  bfind search index.ts        Return a list of paths to all 'index.ts' files.",
        "  bfind search src index.ts    Search for all paths that have 'src' and 'index.ts' somewhere in them."
      )
      .addArgument('[searchTerms...]', {
        description:
          'Each argument is a search term where all terms must match somewhere in a path to be included in the result.',
      })
      .addOption('-f, --fileSearchTerms [terms...]', {
        description: 'Search inside every file in the search result.',
      })
      .addOption('-c, --cwd', { description: 'Search only the current working directory.' })
      .addOption('-R, --relative', {
        description: 'Search only the current working directory, and show the paths relative to it.',
      })
      .addOption('-p, --pipe', { description: 'Output only filepaths, no colors or other information.' })
      .addOption('-O, --only [f,d,fd]', {
        description: 'Output filepaths, dirpaths or both.',
        choices: ['f', 'd', 'fd'],
        defaultValue: 'fd',
      })
      .setAction(async (searchTerms, opts, ctx) => {
        // What is typed in the interactive search is read as the command line of this command
        // A word is an option only when it is one whole, as ` -f `: any other word that starts with `-` is a search term
        const flags = new Set(
          getCommandOptions(ctx.cmd).flatMap((o) => [
            `--${o.long}`,
            ...(o.short ? [`-${o.short}`] : []),
            ...(o.type === 'boolean' ? [`--no-${o.long}`] : []),
          ])
        )
        // Only the options given, not their defaults: what is typed adds to the command line, and only what it gives
        const defaults: Record<string, unknown> = ctx.cmd.parseArgv([]).opts
        const given = (o: object) => {
          return Object.fromEntries(Object.entries(o).filter(([key, value]) => !isEqual(value, defaults[key])))
        }
        await search(searchTerms, given(opts), (words) => {
          const terms = words.filter((word) => word.startsWith('-') && !flags.has(word))
          const rest = words.filter((word) => !terms.includes(word))
          const { args, opts: o } = ctx.cmd.parseArgv(terms.length ? [...rest, '--', ...terms] : rest)
          return { keys: (args[0] as string[] | undefined) ?? [], o: given(o) }
        })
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
