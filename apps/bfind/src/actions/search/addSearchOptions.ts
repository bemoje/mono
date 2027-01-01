import type { Command } from '@bemoje/cli/Command'
import { dottedExtension } from '../../util/dottedExtension'

/**
 * Adds the options of a search that say what is searched and what is done with what is found: those that the
 * prompt and a preset take too.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command has already
export function addSearchOptions<T extends Command<any, any, any, any>>(cmd: T): T {
  cmd
    // path
    .addOption('-f, --filepath [globs...]', {
      group: 'Filepath',
      description: 'Filepath globs. !glob excludes.',
      negate: true,
      takesBareWords: true,
    })
    .addOption('-b, --basename [globs...]', {
      group: 'Filepath',
      description: 'Basename globs. !glob excludes.',
      negate: true,
    })
    .addOption('-e, --ext [exts...]', {
      group: 'Filepath',
      description: 'Extname globs. !ext excludes.',
      negate: true,
      normalizeValue: dottedExtension,
    })
    .addOption('-c, --cwd [dir]', {
      group: 'Filepath',
      description: 'Search from a different root directory.',
      implicitValue: '.',
      negate: true,
    })

    // content
    .addOption('-t, --text [regexes...]', {
      group: 'Content',
      description: 'Content regexes. !regex excludes.',
      negate: true,
    })
    .addOption('-n, --line-numbers', {
      group: 'Content',
      description: 'Add :line:column of the first -t match.',
      negate: true,
    })

    // output
    .addOption('-a, --absolute', {
      group: 'Output',
      description: 'Output absolute paths.',
      negate: true,
    })

    .addOption('-i, --interactive', {
      group: 'Output',
      description: 'Search in the prompt.',
      negate: true,
    })
    .addOption('--open [launch]', {
      group: 'Output',
      description: 'Open file with `<launch> file` command or omit to let OS choose app.',
      implicitValue: '',
      negate: true,
    })
    .addOption('--pipe', {
      group: 'Output',
      description: 'Print the paths.',
      negate: true,
    })
    .addOption('--clip <paths|command>', {
      group: 'Output',
      description: 'Copy the paths, or the command of the search.',
      choices: ['paths', 'command'] as const,
      required: false,
      negate: true,
    })
  return cmd
}
