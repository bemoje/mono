import { Command } from '@bemoje/cli/Command'
import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { SHELLS } from './shell/Shell'
import { SHELL_SETUPS } from './shell/shellSetups'
import type { Shell } from './shell/Shell'
import { addPresetOptions } from '@bemoje/cli-config/addPresetOptions'
import { addSearchOptions } from './actions/search/addSearchOptions'
import { buildIndex } from './actions/buildIndex/buildIndex'
import { configCommand } from '@bemoje/cli-config/configCommand'
import { configFile } from './config'
import { installShellWrapper } from './actions/shell/installShellWrapper'
import pkg from '../package.json' with { type: 'json' }
import { printConfigPaths } from './actions/config/printConfigPaths'
import { presets } from './presets'
import { presetsCommand } from '@bemoje/cli-config/presetsCommand'
import { startSearch } from './actions/search/startSearch'

/** The command line of bfind. */
export const cli = new Command('bfind')
  .setVersion(pkg.version, { short: 'v' })

  .setSummary(pkg.description)
  .setDescription(
    'The paths of the files are indexed, not their contents: those are searched as they are read.',
    'A search keeps the index up to date: it builds it anew in the background when it is outdated.',
    'What is ignored, by regexes and globs, is configurable in the JSON config file (bfind config edit).'
  )

  .setHelpSettings({
    minWidthToWrap: 30,
    truncateOrWrap: 'wrap',
    recursive: true,
    sortSubcommands: false,
  })

  .addOption('-D, --debug', {
    description: 'Show the stack trace of an error.',
  })

  // The search: also what bfind does without a command, which the name is from
  // before
  .addCommand('s | search', (cmd) => {
    const { defaultPreset } = presets.configIfReadable()
    const search = addSearchOptions(cmd)
      .addAliases('f', 'files')
      .setHidden(true)
      .setSummary(
        'Search files: a word without an option is a glob of the path. With -i, in a prompt that searches as you type.'
      )
      .setDescription(
        'Path globs (-f, or words with no option before them), each of which must match:',
        'A plain word matches anywhere in the path. !glob excludes, quoted in bash.',
        'One with wildcards (src/*.ts) matches to its end, at any depth unless absolute.',
        '-b: the same for the file name.',
        '',
        '-e: with or without the dot: ts tsx .json. !json excludes.',
        '-c: search this directory. Without it, the cwd is searched.',
        'Paths are relative to the cwd, and absolute outside it: all with -a.',
        '',
        'Content regexes (-t), each of which must match. !foo: no file that has foo.',
        'A plain one matches the case. /regex/flags has flags: /x/i ignores case,',
        'typed \\/x/i in Git Bash. ^ and $ are the ends of a line; \\s for a space.',
        '-n: path:line:column, of the first match of the first -t term.',
        '',
        'Without -i, a path a line, for a pipe. Exit code 1 when none is found.',
        '--open, --pipe and --clip say what is done with the files found. A later',
        'option wins, also over a preset, but a list only grows. --no-<long> turns a',
        'flag off.',
        '',
        'Presets of the config are named by -p, which takes every word after it: write',
        'it last. defaultPreset of the config is part of every search, before all else.',
        ...(defaultPreset ? [`It is now: ${defaultPreset}`] : []),
        '',
        'bfind shell: have what you type in the prompt in the history of your shell.'
      )

      .addOption('-l, --last', {
        description: 'Start with the last search.',
      })
      .setAction(
        (ctx) => {
          return startSearch(ctx, helpOfBfind)
        },
        { onlyCtx: true }
      )

      .addExample('src index.ts', 'Both words anywhere in the path.')
      .addExample("'src/**/*.ts'", 'Wildcards: matched to the path end.')
      .addExample("src '!test'", "No 'test' in the path.")
      .addExample("-t useEffect '/usememo/i'", 'Both in the content; /i: any case.')
      .addExample('-i', 'Search in the prompt.')
      .addExample('-t foo -n --open code', 'Open the files in VS Code at foo.')
      .addExample('-t foo -p docs', 'With the options of preset docs.')
      .addExample("'**/*.test.ts' --save-preset tests", 'Save it as preset tests.')
    return addPresetOptions(search, presets)
  })

  .addCommand('i | index', (cmd) => {
    return cmd
      .setSummary('Build the search index anew, now: scan all configured directories. A search does so by itself.')
      .addOption('-c, --counts', {
        description: 'Also print how many files there are of each extension. Takes longer.',
      })
      .addOption('-J, --json', {
        description: 'Print what it did as JSON, and nothing else to stdout: how far it is goes to stderr.',
      })
      .setAction(buildIndex)
  })

  .addCommand('p | presets', presetsCommand(presets))

  .addCommand('shell', (cmd) => {
    return cmd
      .setSummary('Have a search typed in the prompt in the history of PowerShell or bash.')
      .setDescription(
        'A search typed in the prompt is a command of the history of your shell: up-arrow',
        'gives bfind --interactive --ext .txt, not bfind -i. The profile of the shell',
        'has a line for it.',
        '',
        'PowerShell:',
        SHELL_SETUPS.powershell.profileLine,
        '',
        'bash:',
        SHELL_SETUPS.bash.profileLine,
        '',
        'bfind shell install <powershell|bash> adds it.'
      )
      .addCommand('powershell', (sub) => {
        return sub.setSummary('Print what the line in the profile of PowerShell loads.').setAction(() => {
          console.log(SHELL_SETUPS.powershell.wrapper)
        })
      })
      .addCommand('bash', (sub) => {
        return sub.setSummary('Print what the line in the profile of bash loads.').setAction(() => {
          console.log(SHELL_SETUPS.bash.wrapper)
        })
      })
      .addCommand('install', (sub) => {
        return sub
          .setSummary('Add the line to the profile of the shell, after asking.')
          .addArgument('<shell>', { description: 'The shell.', choices: [...SHELLS] })
          .addOption('--profile <file>', {
            description: 'The profile, when it is not the default one.',
            required: false,
          })
          .addOption('-y, --yes', { description: 'Add it without asking.' })
          .setAction(async (shell, opts) => {
            await installShellWrapper(shell as Shell, opts)
          })
      })
  })

  // What every config file has, and what is bfind's own
  .addCommand(
    'config',
    configCommand(configFile, { filepath: CONFIG_FILEPATH, historyDirpath: CONFIG_HISTORY_DIRPATH }).addCommand(
      'ps | paths',
      (sub) => {
        return sub
          .setSummary(
            'Print what is in the directory of the config file: what each is, its size and when it changed.'
          )
          .setAction(printConfigPaths)
      }
    )
  )

  .setDefaultCommand('search')

function helpOfBfind(): string {
  return cli.renderHelp()
}
