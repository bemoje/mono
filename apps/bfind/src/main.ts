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
        `${colors.yellow('Examples')}:`,
        `  ${colors.green('bfind s')}                      # Open the prompt.`,
        `  ${colors.green('bfind s src index.ts')}         # Open it with 'src index.ts' typed.`,
        `  ${colors.green('bfind s index.ts -f useMemo')}  # ... and with 'useMemo' in them.`,
        `  ${colors.green('bfind s -f useMemo -p src')}    # -p adds globs of the path after other options.`,
        `  ${colors.green("bfind s -f '^export class'")}   # Files with a line that the regex matches.`,
        `  ${colors.green("bfind s 'src/**/*.ts'")}        # Files whose path matches the glob.`,
        `  ${colors.green('bfind s src -P test -E json')}  # No 'test' in the path, and no .json files.`,
        `  ${colors.green('bfind s -l')}                   # Open it with what was searched last.`
      )
      .addArgument('[globs...]', {
        description:
          'Globs that each must match the file path: a plain word anywhere in it, one with wildcards (src/*.ts) to its end, at any depth unless absolute.',
      })
      .addOption('-p, --path [globs...]', {
        description: 'More globs of the path, after other options. Combined with the arguments.',
        group: 'Path Options',
      })
      .addOption('-P, --ignore-path [globs...]', {
        description: 'Globs of which none may match the file path: as !glob among the others.',
        group: 'Path Options',
      })

      .addOption('-e, --ext [exts...]', {
        description: 'Search only files with these extensions, eg. ts json, or ts|json. All when not given.',
        group: 'Type Options',
      })
      .addOption('-E, --ignore-ext [exts...]', {
        description: 'Search no files with these extensions.',
        group: 'Type Options',
      })
      .addOption('-t, --type [types...]', {
        description: 'Search only files of these types, eg. ts css, or ts|css: bfind config types lists them.',
        group: 'Type Options',
      })
      .addOption('-T, --ignore-type [types...]', {
        description: 'Search no files of these types.',
        group: 'Type Options',
      })

      .addOption('-c, --cwd [dir]', {
        description: 'Search only this directory: the current working directory when none is given.',
        implicitValue: '.',
        group: 'Root Options',
      })
      .addOption('-R, --relative', {
        description:
          'Show the paths relative to the current working directory, and search only it unless -c gives another.',
        group: 'Root Options',
      })

      .addOption('-f, --file [regexes...]', {
        description: 'Regexes that each must match file content.',
        group: 'Content Options',
      })
      .addOption('-s, --case-sensitive', {
        description: 'The regexes of the content (-f) match the case too.',
        group: 'Content Options',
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
      .setAction(buildIndex)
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
