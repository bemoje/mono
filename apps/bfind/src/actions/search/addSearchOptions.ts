import type { Command } from '@bemoje/cli/Command'
import { assertPathRegexes } from './paths/pathRegexes'
import { assertRegexes } from './content/contentTerms'
import { assertSearchNumbers } from './assertSearchNumbers'
import { dottedExtension } from '../../util/dottedExtension'
import { isWindows } from '@bemoje/os/isWindows'

/**
 * Adds the literals and the options of a search that say what is searched and what is done with what is found: those
 * that the prompt and a preset take too.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command has already
export function addSearchOptions<T extends Command<any, any, any, any>>(cmd: T): T {
  // typed on whatever command it is, which has no subcommands
  ;(cmd as Command).addArgument('[literal...]', {
    description: 'Texts that the path has, below the directory searched. !text excludes.',
  })
  cmd
    // path
    .addOption('-g, --glob [globs...]', {
      group: 'Filepath',
      description: 'Globs of that path: a name, or with a / a path. !glob excludes.',
    })
    .addOption('-r, --regex [regexes...]', {
      group: 'Filepath',
      description: 'Regexes of that path, with forward slashes. !regex excludes.',
      assertSourceValue: (value) => {
        assertPathRegexes(value as string[])
      },
    })
    .addOption('-e, --ext [exts...]', {
      group: 'Filepath',
      description: 'Extname globs. !ext excludes.',
      normalizeValue: dottedExtension,
    })
    .addOption('-c, --cwd [dir]', {
      group: 'Filepath',
      description: 'Search from a different root directory.',
      implicitValue: '.',
    })
    .addOption('--case-insensitive', {
      group: 'Filepath',
      description: 'Ignore the case in the literals, the globs and the regexes of the path.',
      defaultValue: !!isWindows(),
      defaultValueDescription: 'true on Windows',
    })

    // content
    .addOption('-t, --content-regex [regexes...]', {
      group: 'Content',
      description: 'Content regexes. !regex excludes.',
      assertSourceValue: (value) => {
        assertRegexes(value as string[])
      },
    })
    .addOption('-n, --line-numbers', {
      group: 'Content',
      description: 'Add :line:column of the first -t match.',
    })
    .addOption('--content-search-max-size-mb <n>', {
      group: 'Content',
      description: 'Do not search the content of a larger file.',
      type: 'number',
      defaultValue: 1,
      assertSourceValue: (value) => {
        assertSearchNumbers({ contentSearchMaxSizeMb: value as number })
      },
    })

    // output
    .addOption('-a, --absolute', {
      group: 'Output',
      description: 'Output absolute paths.',
    })

    .addOption('-i, --interactive', {
      group: 'Output',
      description: 'Search in the prompt.',
    })
    .addOption('--max-prompt-results <n>', {
      group: 'Output',
      description: 'Limit the results that the prompt shows. Zero: all.',
      type: 'number',
      defaultValue: 0,
      assertSourceValue: (value) => {
        assertSearchNumbers({ maxPromptResults: value as number })
      },
    })
    .addOption('--open [launch]', {
      group: 'Output',
      description: 'Open file with `<launch> file` command or omit to let OS choose app.',
      implicitValue: '',
    })
    .addOption('--pipe', {
      group: 'Output',
      description: 'Print the paths.',
    })
    .addOption('--clip [paths|command]', {
      group: 'Output',
      description: 'Copy the paths, as when given alone, or the command of the search.',
      choices: ['paths', 'command'] as const,
      implicitValue: 'paths',
    })
  return cmd
}
