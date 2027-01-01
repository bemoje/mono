import { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import { SHELLS } from './shell/Shell'
import { SHELL_SETUPS } from './shell/shellSetups'
import type { Shell } from './shell/Shell'
import { addIndexOptions } from './actions/buildIndex/addIndexOptions'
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
import { relativeRootdirsIn } from './relativeRootdirsIn'
import { refusedSearchNumbersIn } from './refusedSearchNumbersIn'
import { unmovedIgnoreListsIn } from './unmovedIgnoreListsIn'
import { upgradeConfig } from './upgradeConfig'
import { isHelpOnlySearch } from './actions/search/isHelpOnlySearch'
import pkg from '../package.json' with { type: 'json' }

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
        // only a search had the words that are gone
        hintFor: (word, cmd) => {
          return isSearch(cmd) ? hintForRemoved(word) : undefined
        },
        assertSavable: assertSavableSearch,
        assertValues: assertGivenSearchNumbers,
        // before it searches
        readsEveryPreset: isSearch,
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
          ...relativeRootdirsIn(content, app),
          ...refusedSearchNumbersIn(content, app),
          ...unmovedIgnoreListsIn(content, app),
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
        'Search files: a word without an option is a text of the path. With -i, in a prompt that searches as you type.'
      )
      .setDescription(
        'Literals, the words with no option before them: the path has each of them.',
        'Nothing in one is a wildcard. !text excludes, quoted in bash.',
        'Globs (-g), each of which must match: *.ts is a name, src/** a path, docs/ a',
        'directory. a|b is either. Regexes (-r) of the path, each of which must match.',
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
        'bfind shell: have Tab complete bfind in your shell, and what you type in the prompt',
        'in its history.'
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

  // the command completion, and what bfind shell prints of it
  .use(completion())

  .addCommand('i | index', (cmd) => {
    return addIndexOptions(cmd)
      .setSummary('Build the search index anew, now: scan the root directories. A search does so by itself.')
      .setDescription(
        'What --ignore or --ignore-regex is of is left out, and a directory left out is',
        'not walked. Their values add to the default, and !pattern says that what it is',
        'of is not ignored after all.',
        '',
        'The index keeps the options given: a search that builds it anew uses them.',
        'Without them, the defaults again.',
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

  .addCommand('shell', (cmd) => {
    return cmd
      .setSummary('Have PowerShell or bash complete bfind, and keep a search of the prompt in its history.')
      .setDescription(
        'Tab completes the commands, the flags and their values, as the names of presets.',
        '',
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
        return sub.setSummary('Print what the line in the profile of PowerShell loads.').setAction(
          (ctx) => {
            console.log(`${SHELL_SETUPS.powershell.wrapper}\n${ctx.cmd.plugins.completion.script('powershell')}`)
          },
          { onlyCtx: true }
        )
      })
      .addCommand('bash', (sub) => {
        return sub.setSummary('Print what the line in the profile of bash loads.').setAction(
          (ctx) => {
            console.log(`${SHELL_SETUPS.bash.wrapper}\n${ctx.cmd.plugins.completion.script('bash')}`)
          },
          { onlyCtx: true }
        )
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
            const { installShellWrapper } = await import('./actions/shell/installShellWrapper')
            await installShellWrapper(shell as Shell, opts)
          })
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
