import { Command } from '@bemoje/cli/Command'
import { PRESET_MARK } from './actions/search/Presets'
import { addSearchOptions } from './actions/search/addSearchOptions'
import { assertNoRegexMadePath } from './actions/search/assertNoRegexMadePath'
import { buildIndex } from './actions/buildIndex/buildIndex'
import { configCommand } from '@bemoje/cli-config/configCommand'
import { configFile } from './config'
import { getSearchOptions } from './actions/search/getSearchOptions'
import { parseSearchInput } from './actions/search/prompt/parseSearchInput'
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

  .addCommand('f | files', (cmd) => {
    return (
      addSearchOptions(cmd)
        .setSummary(
          'Search files, in a prompt that searches as you type: the options fill in what it starts with.'
        )

        .addArgument('[presets...]', {
          description:
            'Presets of the config (presets), as +<name>, whose options are typed before the others, as -l types what was searched last. In the prompt too.',
          choices: getPresetChoices(),
        })

        // other
        .addOption('-I, --no-interactive', {
          description:
            'Print the paths found, a line each, without the prompt: for a pipe. Exit code 1 when none.',
        })
        .addOption('-l, --last', {
          description: 'Start with what was searched last typed, and what else is given after it.',
        })
        .setAction(startSearch, { onlyCtx: true })

        .addExample('-f src index.ts', 'Both words anywhere in the path.')
        .addExample("-f 'src/**/*.ts'", 'Wildcards: matched to the path end.')
        .addExample("-f src '!test'", "No 'test' in the path.")
        .addExample("-t useEffect '/usememo/i'", 'Both in the content; /i: any case.')
        .addExample('+docs -t foo', 'With the options of preset docs.')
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
        .setSummary('The presets of bfind files: list them, or set or remove one.')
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
                description: 'Options of bfind files and their values, as they are typed there.',
              })
              // The words are options of another command
              .setFirstArgumentEndsOptions()
              .setAction((name, words) => {
                assertNoRegexMadePath(parseSearchInput(getSearchOptions(), words))
                setPreset(name, words)
              })
              .addExample("docs --text '/\\bfoo\\b/i' -e md", 'Then: bfind files +docs')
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
            'Print what is in the folder of the config file: what each is, its size and when it changed.'
          )
          .setAction(printConfigPaths)
      })
  )

// As `bfind files` takes them, as +docs. None also for a config that cannot be
// read: the search says why, and `bfind config` can still mend it
function getPresetChoices(): string[] | undefined {
  try {
    const names = Object.keys(configFile.load().presets)
    return names.length
      ? names.map((name) => {
          return `${PRESET_MARK}${name}`
        })
      : undefined
  } catch {
    return undefined
  }
}
