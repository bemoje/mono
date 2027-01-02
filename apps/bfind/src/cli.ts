import { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import { BASH_WRAPPER } from './shell/bashWrapper'
import type { CompletionShell } from '@bemoje/cli/CompletionShell'
import { POWERSHELL_WRAPPER } from './shell/powershellWrapper'
import { addIndexOptions } from './actions/buildIndex/addIndexOptions'
import { addRemovedIndexOptions } from './actions/buildIndex/removedIndexOptions'
import { hintForRemovedIndexOption } from './actions/buildIndex/removedIndexOptions'
import { addSearchOptions } from './actions/search/addSearchOptions'
import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { CONFIG_HISTORY_MAX } from './constants'
import { BfindConfigStore } from './BfindConfigStore'
import { assertGivenSearchNumbers } from './actions/search/assertGivenSearchNumbers'
import { assertSavableSearch } from './actions/search/assertSavableSearch'
import { assertSearchNumbers } from './actions/search/assertSearchNumbers'
import { completion } from '@bemoje/cli/completion'
import { config } from '@bemoje/cli-config/config'
import { env } from '@bemoje/cli/env'
import { addRemovedOptions } from './actions/search/removedOptions'
import { hintForRemoved } from './actions/search/removedOptions'
import { relativeIncludesIn } from './relativeIncludesIn'
import { refusedSearchNumbersIn } from './refusedSearchNumbersIn'
import { unmovedIgnoreListsIn } from './unmovedIgnoreListsIn'
import { unmovedSearchValuesIn } from './unmovedSearchValuesIn'
import { upgradeConfig } from './upgradeConfig'
import { isHelpOnlySearch } from './actions/search/isHelpOnlySearch'
import pkg from '../package.json' with { type: 'json' }

// the function of each shell that stands in front of bfind
const WRAPPERS: Readonly<Record<CompletionShell, string>> = {
  powershell: POWERSHELL_WRAPPER,
  bash: BASH_WRAPPER,
}

/**
 * The command line of bfind. What a command runs is loaded as it runs: the help, and a Tab of the shell, wait for none
 * of it.
 */
export const cli = new Command('bfind')
  .setVersion(pkg.version, { short: 'v' })

  .setSummary(pkg.description)
  .setDescription(
    'The paths of the files are indexed, not their contents: those are searched as they are read.',
    'A search keeps the index up to date: it builds it anew in the background when it is outdated.',
    'What is indexed and ignored is said by the options of bfind index. Their defaults, as those of any option,',
    'are set in the config file: bfind config edit.'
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

  // A variable of each option: before the config, so that it is asked first
  .use(env({ prefix: 'BFIND' }))
  // The command config, and the presets of the commands
  .use(
    config({
      filepath: CONFIG_FILEPATH,
      history: { dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX },
      defaults: true,
      presets: {
        // a search and a build of the index had options that are gone
        hintFor: (word, cmd) => {
          if (isSearch(cmd)) {
            return hintForRemoved(word)
          }
          return cmd.name === 'index' ? hintForRemovedIndexOption(word) : undefined
        },
        assertSavable: assertSavableSearch,
        assertValues: assertGivenSearchNumbers,
        // before it searches
        parsesEveryPreset: isSearch,
      },
      store: (kept) => {
        return new BfindConfigStore(kept)
      },
      upgrade: upgradeOwnConfig,
      isHelpOnly: (run) => {
        return isSearch(run.cmd) && isHelpOnlySearch(run)
      },
      check: (content, app) => {
        return [
          ...relativeIncludesIn(content, app),
          ...refusedSearchNumbersIn(content, app),
          ...unmovedIgnoreListsIn(content, app),
          ...unmovedSearchValuesIn(content),
        ]
      },
    })
  )
  // What is bfind's own
  .use((cmd) => {
    cmd.plugins.config.command.addCommand('ps | paths', (sub) => {
      return sub
        .setSummary(
          'Print what is in the directory of the config file: what each is, its size and when it changed.'
        )
        .setAction(async () => {
          const { printConfigPaths } = await import('./actions/config/printConfigPaths')
          printConfigPaths()
        })
    })
    return cmd
  })

  // The search: also what bfind does without a command, which the name is from
  // before
  .addCommand('s | search', (cmd) => {
    return addRemovedOptions(addSearchOptions(cmd))
      .addAliases('f', 'files')
      .setHideFromHelp(true)
      .setSummary(
        'Search files: a word without an option is a glob of the path. With -i, in a prompt that searches as you type.'
      )
      .setDescription(
        'Globs, the words with no option before them: the path matches each. One',
        'without * or ? is found anywhere in it. !glob excludes. Quote * ? ! in bash.',
        '-g: globs too, but one without wildcards is the exact name or path: *.ts is a',
        'name, src/** a path, docs/ a directory. In each of these globs, a|b is either.',
        '-r: regexes of the path, each of which must match.',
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
        '--open, --pipe and --clip say what is done with the files found; --clip',
        'alone copies the paths. A later option wins, also over a preset, but a list',
        'only grows. --no-<long> turns off a flag, --open, --clip or --cwd, also what',
        'a default or a preset turned on.',
        '',
        'Defaults of the options: bfind config edit. bfind config defaults prints them.',
        '',
        'Presets of the config are named by -p, which takes every word after it: write',
        'it last.',
        '',
        'bfind completion: have Tab complete bfind in your shell, and keep a search of',
        'the prompt in its history.'
      )

      .addOption('-l, --last', {
        description: 'Start with the last search.',
        hideFromConfig: true,
      })
      .addOption('--reindex-after-minutes <n>', {
        description: 'Build an index older than this anew, in the background. Zero: at every search.',
        type: 'number',
        defaultValue: 10,
        assertSourceValue: (value) => {
          assertSearchNumbers({ reindexAfterMinutes: value as number })
        },
      })
      .setAction(
        async (ctx) => {
          const { startSearch } = await import('./actions/search/startSearch')
          return startSearch(ctx, helpOfBfind, indexCommandOfBfind)
        },
        { onlyCtx: true }
      )

      .addExample('src index.ts', 'Both words anywhere in the path.')
      .addExample("-g 'src/**/*.ts'", 'A glob of a path.')
      .addExample("src '!test'", "No 'test' in the path.")
      .addExample("-t useEffect '/usememo/i'", 'Both in the content; /i: any case.')
      .addExample('-i', 'Search in the prompt.')
      .addExample('-t foo -n --open code', 'Open the files in VS Code at foo.')
      .addExample('-t foo -p docs', 'With the options of preset docs.')
      .addExample("-g '*.test.ts' --save-preset tests", 'Save it as preset tests.')
  })

  // the command completion, which was shell before
  .use(
    completion({
      addedScript: (shell) => {
        return WRAPPERS[shell]
      },
      formerName: 'shell',
      summary: 'Have Tab complete bfind, and keep a search of the prompt in the history of your shell.',
      description: [
        'Tab completes the commands, the flags and their values, such as the names of presets.',
        '',
        'A search typed in the prompt is a command of the history of your shell: up-arrow',
        'gives bfind --interactive --ext .txt, not bfind -i.',
        '',
        'bfind completion install <shell> adds the line for both to the profile.',
      ],
    })
  )

  .addCommand('i | index', (cmd) => {
    return addRemovedIndexOptions(addIndexOptions(cmd))
      .setSummary('Build the search index anew, now: scan the included directories. A search does so by itself.')
      .setDescription(
        'The lists of --include, --ignore and --ignore-regex add up, also to their',
        'default. --include says what is walked, --ignore takes out of it, and !pattern',
        'puts back. A directory that is ignored is not walked, but for an include',
        'below it. In a glob, a|b is either. Nothing is ignored until you say so.',
        '',
        'The index keeps the options given: a search that builds it anew uses them.',
        'Without them, the index is built with the defaults again.',
        '',
        'Defaults: bfind config edit, as "defaults": { "bfind index": ... }. A list',
        'there replaces that of bfind.'
      )
      .addOption('-c, --counts', {
        description: 'Also print how many files there are of each extension. Takes longer.',
      })
      .addOption('-J, --json', {
        description: 'Print what it did as JSON, and nothing else to stdout: how far it is goes to stderr.',
      })
      .setAction(async (opts, ctx) => {
        const [{ buildIndex }, { indexRecipeOf }] = await Promise.all([
          import('./actions/buildIndex/buildIndex'),
          import('./actions/buildIndex/indexRecipeOf'),
        ])
        return buildIndex(indexRecipeOf(ctx), opts)
      })
  })

  .setDefaultCommand('search')

// declared with its type: the type of the command line would else be of itself
function upgradeOwnConfig(content: unknown): unknown {
  // the search alone took presets before, one list of them
  return cli.plugins.config.withPresetsOf(upgradeConfig(content, cli), cli.commands.search)
}

function isSearch(cmd: ICommand): boolean {
  return cmd.name === 'search'
}

function helpOfBfind(): string {
  return cli.renderHelp()
}

function indexCommandOfBfind(): ICommand {
  return cli.commands.index
}
