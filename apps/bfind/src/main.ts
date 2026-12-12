import { Command } from '@bemoje/cli/Command'
import { buildIndex } from './actions/buildIndex/buildIndex'
import colors from 'ansi-colors'
import { configCommand } from '@bemoje/cli-config/configCommand'
import { configFile } from './config'
import { parentPort } from 'node:worker_threads'
import pkg from '../package.json' with { type: 'json' }
import { printConfigPaths } from './actions/config/printConfigPaths'
import { printFileTypes } from './actions/config/printFileTypes'
import { runCli } from '@bemoje/cli/runCli'
import { serveContentSearch } from './actions/search/content/serveContentSearch'
import { startSearch } from './actions/search/startSearch'

const cli = new Command('bfind')
  .setVersion(pkg.version)
  .setSummary(pkg.description)
  .setDescription(
    'The paths of the files are indexed, not their contents: those are searched as they are read.',
    'A search keeps the index up to date: it builds it anew in the background when it is outdated.',
    'What is ignored, by regexes and globs, is configurable in the JSON config file (bfind config edit).'
  )
  .addOption('-D, --debug', { description: 'Show the stack trace of an error.' })
  .helpConfiguration((help) => {
    help.recursive = true
  })
  .addCommand('search', (cmd) => {
    return cmd
      .addAliases('s')
      .setSummary('Search files, in a prompt that searches as you type: the options fill in what it starts with.')
      .setDescription(
        '',
        `${colors.yellow('Examples')}:`,
        `  ${colors.green('bfind s')}                      # Open the prompt.`,
        `  ${colors.green('bfind s src index.ts')}         # Open it with 'src index.ts' typed.`,
        `  ${colors.green('bfind s index.ts -f useMemo')}  # ... and with 'useMemo' in them.`,
        `  ${colors.green('bfind s -f useMemo -p src')}    # -p adds path terms after other options.`,
        `  ${colors.green("bfind s -x '^export\\sclass'")}  # Files with a line that the regex matches.`,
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
      .addOption('-x, --regex [patterns...]', {
        description:
          'Regexes that each must match file content, ignoring case. ^ and $ are the ends of a line; \\s for a space.',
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
      .setAction((_terms, _opts, ctx) => {
        return startSearch(ctx)
      })
  })

  .addCommand('index', (cmd) => {
    return cmd
      .addAliases('i')
      .setSummary('Build the search index anew, now: scan all configured directories. A search does so by itself.')
      .addOption('-c, --counts', {
        description: 'Also print how many files there are of each extension and of each file type. Takes longer.',
      })
      .addOption('-J, --json', {
        description: 'Print what it did as JSON, and nothing else to stdout: how far it is goes to stderr.',
      })
      .setAction((opts) => {
        return buildIndex(opts)
      })
  })

  // What every config file has (configCommand), and what is bfind's own
  .addCommand(
    'config',
    configCommand(configFile)
      .setGroup('Configuration Commands')
      .addCommand('paths', (sub) => {
        return sub
          .addAliases('ps')
          .setSummary(
            'Print what is in the folder of the config file: what each is, its size and when it changed.'
          )
          .setAction(printConfigPaths)
      })
      .addCommand('types', (sub) => {
        return sub
          .addAliases('t')
          .setSummary('Print the file types that -t and ignoreTypes know, each with globs of the file name.')
          .setAction(printFileTypes)
      })
  )

if (parentPort) {
  // This file is started again as the thread that searches the contents of files (`startContentSearchThread`)
  serveContentSearch(parentPort)
} else {
  // An error shows only its message, unless --debug
  void runCli(cli, {
    stack: (opts) => {
      return !!opts.debug
    },
  })
}
