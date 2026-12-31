import { toError } from '@bemoje/fn/toError'
import { Command } from '@bemoje/cli/Command'
import { PRESET_MARK } from './actions/search/Presets'
import { addSearchOptions } from './actions/search/addSearchOptions'
import { buildIndex } from './actions/buildIndex/buildIndex'
import { configCommand } from '@bemoje/cli-config/configCommand'
import { configFile } from './config'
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
          '-c: the current working directory when no value is given.',
          '-R: paths relative to the cwd, and only it is searched unless -c gives another.',
          '',
          'Content regexes (-t), each of which must match. !foo: no file that has foo.',
          'A plain one matches the case. /regex/flags has flags: /x/i ignores case,',
          'typed \\/x/i in Git Bash. ^ and $ are the ends of a line; \\s for a space.',
          '-n: path:line:column, of the first match of the first -t term.',
          '',
          'Presets of the config are typed as +<name>, in the prompt too. Their options',
          'go before the others, as -l types what was searched last. The preset default',
          'is part of every search, before all else.',
          '-a: what enter does without asking, in place of defaultActions of the config.',
          '-I, --no-interactive: a path a line, for a pipe. Exit code 1 when none is',
          'found. --interactive takes back that of a preset: the later one wins.'
        )

        .addArgument('[presets...]', {
          description: 'Saved options, as +<name>.',
          choices: getPresetChoices(),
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
        .setSummary('The presets of a search: list them, or set or remove one.')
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
    )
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

// As a search takes them, as +docs. None also for a config that cannot be
// read: the search says why, and `bfind config` can still mend it
function getPresetChoices(): string[] | undefined {
  try {
    const names = Object.keys(configFile.load().presets)
    return names.length
      ? names.map((name) => {
          return `${PRESET_MARK}${name}`
        })
      : undefined
  } catch (error) {
    const failure = toError(error)
    if (!isOfTheConfig(failure)) {
      throw failure
    }
    return undefined
  }
}

// Not JSON, not as the schema says, or a failure of the file system
function isOfTheConfig(error: Error): boolean {
  return error.cause instanceof SyntaxError || error.name === 'SchemaValidationError' || 'syscall' in error
}
