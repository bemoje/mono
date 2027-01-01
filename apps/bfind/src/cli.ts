import { toError } from '@bemoje/fn/toError'
import { Command } from '@bemoje/cli/Command'
import type { Config } from './config'
import { PRESET_MARK } from './actions/search/Presets'
import { SHELLS } from './shell/Shell'
import { SHELL_SETUPS } from './shell/shellSetups'
import type { Shell } from './shell/Shell'
import { addSearchOptions } from './actions/search/addSearchOptions'
import { buildIndex } from './actions/buildIndex/buildIndex'
import { configCommand } from '@bemoje/cli-config/configCommand'
import { configFile } from './config'
import { defaultPreset } from './actions/presets/defaultPreset'
import { installShellWrapper } from './actions/shell/installShellWrapper'
import pkg from '../package.json' with { type: 'json' }
import { printConfigPaths } from './actions/config/printConfigPaths'
import { printPresets } from './actions/presets/printPresets'
import { removePreset } from './actions/presets/removePreset'
import { setPreset } from './actions/presets/setPreset'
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
    const { presets, defaultPreset } = readPresets()
    return (
      addSearchOptions(cmd)
        .addAliases('f', 'files')
        .setHidden(true)
        .setSummary(
          'Search files, in a prompt that searches as you type: the options fill in what it starts with.'
        )
        .setDescription(
          'Path globs (-f), each of which must match:',
          'A plain word matches anywhere in the path. !glob excludes, quoted in bash.',
          'One with wildcards (src/*.ts) matches to its end, at any depth unless absolute.',
          'In the prompt, a word typed before any option is a path glob too.',
          '-b: the same for the file name.',
          '',
          '-e: with or without the dot: ts tsx .json. !json excludes.',
          '-c: search this directory. Without it, the cwd is searched.',
          'Paths are relative to the cwd, and absolute outside it: all with -A.',
          '',
          'Content regexes (-t), each of which must match. !foo: no file that has foo.',
          'A plain one matches the case. /regex/flags has flags: /x/i ignores case,',
          'typed \\/x/i in Git Bash. ^ and $ are the ends of a line; \\s for a space.',
          '-n: path:line:column, of the first match of the first -t term. -N: not.',
          '',
          'Presets of the config are typed as +<name>, in the prompt too. Their options',
          'go before the others, as -l types what was searched last. defaultPreset of the',
          'config is part of every search, before all else: bfind presets default.',
          ...(defaultPreset ? [`It is now: ${defaultPreset}`] : []),
          '-a: what enter does without asking, in place of defaultActions of the config.',
          '-I, --no-interactive: a path a line, for a pipe. Exit code 1 when none is',
          'found. -i, --interactive takes back that of a preset: the later one wins.',
          '',
          'bfind shell: have what you type in the prompt in the history of your shell.'
        )

        .addArgument('[presets...]', {
          description: 'Saved options, as +<name>.',
          choices: presetChoicesOf(presets),
        })

        // other
        .addOption('-l, --last', {
          description: 'Start with the last search.',
        })
        .addOption('-s, --save-preset <name>', {
          description: 'Save as a preset; no search.',
          required: false,
        })
        .setAction(startSearch, { onlyCtx: true })

        .addExample('-f src index.ts', 'Both words anywhere in the path.')
        .addExample("-f 'src/**/*.ts'", 'Wildcards: matched to the path end.')
        .addExample("-f src '!test'", "No 'test' in the path.")
        .addExample("-t useEffect '/usememo/i'", 'Both in the content; /i: any case.')
        .addExample('+docs -t foo', 'With the options of preset docs.')
        .addExample("-f '**/*.test.ts' --save-preset tests", 'Save it as preset tests.')
    )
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

  .addCommand('p | presets', (cmd) => {
    return (
      cmd
        .setSummary('The presets of a search: list, set or remove them, and the defaultPreset.')
        // A command with subcommands has no action: without one, this lists
        .use((ctx, next) => {
          return ctx.name === 'presets' ? printPresets() : next()
        })
        .addCommand('s | set', (sub) => {
          return (
            sub
              .setSummary('Save the words as a preset, in place of one of that name.')
              .addArgument('<name>', { description: 'What it is typed with, after a +.' })
              .addArgument('<words...>', {
                description: 'Options of a search and their values, as they are typed there.',
              })
              // The words are options of another command
              .setFirstArgumentEndsOptions()
              .setAction((name, words) => {
                setPreset(name, words)
              })
              .addExample("docs --text '/\\bfoo\\b/i' -e md", 'Then: bfind +docs')
          )
        })
        .addCommand('r | remove', (sub) => {
          return sub
            .setSummary('Remove a preset.')
            .addArgument('<name>', { description: 'The name of the preset.' })
            .setAction((name) => {
              removePreset(name)
            })
        })
        .addCommand('d | default', (sub) => {
          return (
            sub
              .setSummary('Set, clear or print the defaultPreset, which every search starts from.')
              .addArgument('[words...]', {
                description: 'Options of a search and their values. Without any, it is printed.',
              })
              .addOption('--clear', { description: 'Empty it.' })
              // The words are options of another command
              .setUnknownOptionsAsArguments()
              .setFirstArgumentEndsOptions()
              .setAction((words, opts) => {
                defaultPreset(words, opts)
              })
              .addExample('-n -e ts', 'Every search: ts files, with line numbers.')
          )
        })
    )
  })

  .addCommand('shell', (cmd) => {
    return cmd
      .setSummary('Have a search typed in the prompt in the history of PowerShell or bash.')
      .setDescription(
        'A search typed in the prompt is a command of the history of your shell: up-arrow',
        'gives bfind -e .txt, not bfind. The profile of the shell has a line for it.',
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
    configCommand(configFile) //
      .addCommand('ps | paths', (sub) => {
        return sub
          .setSummary(
            'Print what is in the directory of the config file: what each is, its size and when it changed.'
          )
          .setAction(printConfigPaths)
      })
  )

  .setDefaultCommand('search')

// None for a config that cannot be read: the search says why, and
// `bfind config` can still mend it
function readPresets(): Pick<Config, 'presets' | 'defaultPreset'> {
  try {
    return configFile.load()
  } catch (error) {
    const failure = toError(error)
    if (!isOfTheConfig(failure)) {
      throw failure
    }
    return { presets: {}, defaultPreset: '' }
  }
}

// Not JSON, not as the schema says, or a failure of the file system
function isOfTheConfig(error: Error): boolean {
  return error.cause instanceof SyntaxError || error.name === 'SchemaValidationError' || 'syscall' in error
}

// As a search takes them, as +docs
function presetChoicesOf(presets: Readonly<Config['presets']>): string[] | undefined {
  const names = Object.keys(presets)
  return names.length
    ? names.map((name) => {
        return `${PRESET_MARK}${name}`
      })
    : undefined
}
