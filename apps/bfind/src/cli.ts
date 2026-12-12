import { Command } from '@bemoje/cli/Command'
import { PRESET_MARK } from './actions/search/Presets'
import { SEARCH_ACTIONS } from './actions/search/prompt/SearchAction'
import { buildIndex } from './actions/buildIndex/buildIndex'
import { configCommand } from '@bemoje/cli-config/configCommand'
import { configFile } from './config'
import pkg from '../package.json' with { type: 'json' }
import { printConfigPaths } from './actions/config/printConfigPaths'
import { startSearch } from './actions/search/startSearch'

/** The command line of bfind. */
export const cli = new Command('bfind')
  .setVersion(pkg.version)
  .setSummary(pkg.description)
  .setDescription(
    'The paths of the files are indexed, not their contents: those are searched as they are read.',
    'A search keeps the index up to date: it builds it anew in the background when it is outdated.',
    'What is ignored, by regexes and globs, is configurable in the JSON config file (bfind config edit).'
  )
  .helpConfiguration((help) => {
    return help.setOptions({
      minWidthToWrap: 30,
      recursive: true, //
    })
  })

  .addOption('-D, --debug', { description: 'Show the stack trace of an error.' })

  .addCommand('f | file', (cmd) => {
    return (
      cmd
        .setSummary(
          'Search files, in a prompt that searches as you type: the options fill in what it starts with.'
        )

        .addArgument('[presets...]', {
          description:
            'Presets of the config (presets), as +<name>, whose options are typed before the others, as -l types what was searched last. In the prompt too.',
          choices: typedPresets(),
        })

        // path
        .addOption('-f, --filepath [globs...]', {
          description:
            'Globs that each must match the file path: a plain word anywhere in it, one with wildcards (src/*.ts) to its end, at any depth unless absolute. In the prompt, a word typed before any option is one too.',
          group: 'Filepath Options',
        })
        .addOption('-F, --ignore-filepath [globs...]', {
          description: 'Globs of which none may match the file path: as !glob among the others.',
          group: 'Filepath Options',
        })
        .addOption('-b, --basename [globs...]', {
          description:
            'Globs that each must match the file name, as those of -f the path: -b test, or -b *.test.ts.',
          group: 'Filepath Options',
        })
        .addOption('-B, --ignore-basename [globs...]', {
          description: 'Globs of which none may match the file name.',
          group: 'Filepath Options',
        })
        .addOption('-e, --ext [exts...]', {
          description: 'Search only files with these extensions, with or without the dot: ts tsx .json.',
          group: 'Filepath Options',
        })
        .addOption('-E, --ignore-ext [exts...]', {
          description: 'Search no files with these extensions.',
          group: 'Filepath Options',
        })
        .addOption('-c, --cwd [dir]', {
          description: 'Search only this directory: the current working directory when none is given.',
          implicitValue: '.',
          group: 'Filepath Options',
        })
        .addOption('-R, --relative', {
          description:
            'Show the paths relative to the current working directory, and search only it unless -c gives another.',
          group: 'Filepath Options',
        })

        // content
        .addOption('-t, --text [regexes...]', {
          description:
            'Regexes that each must match file content: plain, which match the case, or /regex/flags (/x/i ignores it; \\/x/i in Git Bash). ^ and $ are the ends of a line; \\s for a space.',
          group: 'File Content Options',
        })

        // other
        .addOption('-I, --no-interactive', {
          description:
            'Print the paths found, a line each, without the prompt: for a pipe. Exit code 1 when none.',
        })
        .addOption('-l, --last', {
          description: 'Start with what was searched last typed, and what else is given after it.',
        })
        .addOption('-a, --action [actions...]', {
          description: 'Preset actions, skipping pick action prompt. See also defaultActions in config.',
          choices: [...SEARCH_ACTIONS],
        })

        .setAction(startSearch, { onlyCtx: true })

        .addExample('', 'Open the interactive search prompt.')
        .addExample('-f **/package.json')
        .addExample('-f **/package.json -t eslint')
        .addExample('-f index.ts -t useMemo', "... and with 'useMemo' in the content.")
        .addExample("-t '^export\\sclass'", 'Files with a line that the regex matches.')
        .addExample("-t '/usememo/i'", "'useMemo' in any case.")
        .addExample("-f 'src/**/*.ts'", 'Files whose path matches the glob.')
        .addExample('-b *.test.ts -B e2e', "Test files, but none with 'e2e' in the name.")
        .addExample('-f src -e ts tsx json -F test', "TypeScript and JSON files, and no 'test' in the path.")
        .addExample('-l', 'Open it with what was searched last.')
        .addExample('+docs -t foo', 'Open it with the options of the preset docs of the config typed first.')
        .addExample('-f src -a openInEditor', 'Enter opens the files selected in the editor, without asking.')
        .addExample('-f src -I', 'Print the paths found, without the prompt.')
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

      .addExample('', 'Build the index anew, now.')
      .addExample('-c', '... with how many files there are of each extension.')
  })

  // What every config file has (configCommand), and what is bfind's own
  .addCommand(
    'config',
    configCommand(configFile)
      .setGroup('Configuration Commands')

      .addCommand('ps | paths', (sub) => {
        return sub
          .setSummary(
            'Print what is in the folder of the config file: what each is, its size and when it changed.'
          )
          .setAction(printConfigPaths)

          .addExample('', 'Print what is in its folder.')
      })
  )

/**
 * The presets of the config, as `bfind file` takes them: `+docs`. Nothing when there are none, or the config cannot be
 * read: the search says why, and `bfind config` can still mend it.
 */
function typedPresets(): string[] | undefined {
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
