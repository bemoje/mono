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
      description: 'Path globs. !glob excludes.',
      group: 'Filepath Options',
      negate: true,
      takesBareWords: true,
    })
    .addOption('-b, --basename [globs...]', {
      description: 'File name globs. !glob excludes.',
      group: 'Filepath Options',
      negate: true,
    })
    .addOption('-e, --ext [exts...]', {
      description: 'Extensions. !ext excludes.',
      group: 'Filepath Options',
      negate: true,
      normalizeValue: dottedExtension,
    })
    .addOption('-c, --cwd [dir]', {
      description: 'Search this directory, not the cwd.',
      implicitValue: '.',
      group: 'Filepath Options',
      negate: true,
    })
    .addOption('-a, --absolute', {
      description: 'Show every path absolute.',
      group: 'Filepath Options',
      negate: true,
    })

    // content
    .addOption('-t, --text [regexes...]', {
      description: 'Content regexes. !regex excludes.',
      group: 'File Content Options',
      negate: true,
    })
    .addOption('-n, --line-numbers', {
      description: 'Add :line:column of the first -t match.',
      group: 'File Content Options',
      negate: true,
    })

    // other
    .addOption('-i, --interactive', {
      description: 'Search in the prompt.',
      negate: true,
    })
    .addOption('--open [launch]', {
      description: 'Open the files: with the app of the OS, or <launch>.',
      implicitValue: '',
      negate: true,
    })
    .addOption('--pipe', {
      description: 'Print the paths.',
      negate: true,
    })
    .addOption('--clip <paths|command>', {
      description: 'Copy the paths, or the command of the search.',
      choices: ['paths', 'command'],
      required: false,
      negate: true,
    })
  return cmd
}
