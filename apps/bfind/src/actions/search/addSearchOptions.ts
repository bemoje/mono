import type { Command } from '@bemoje/cli/Command'
import { SEARCH_ACTIONS } from './prompt/SearchAction'

/**
 * Adds the options of a search that say what is searched and what is done with what is found: those that the
 * prompt and a preset take too.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command has already
export function addSearchOptions<Files extends Command<any, any, any, any>>(files: Files): Files {
  files
    // path
    .addOption('-f, --filepath [globs...]', {
      description: 'Path globs. !glob excludes.',
      group: 'Filepath Options',
    })
    .addOption('-b, --basename [globs...]', {
      description: 'File name globs. !glob excludes.',
      group: 'Filepath Options',
    })
    .addOption('-e, --ext [exts...]', {
      description: 'Extensions. !ext excludes.',
      group: 'Filepath Options',
    })
    .addOption('-c, --cwd [dir]', {
      description: 'Search this directory, not the cwd.',
      implicitValue: '.',
      group: 'Filepath Options',
    })
    .addOption('-A, --absolute', {
      description: 'Show every path absolute.',
      negate: true,
      group: 'Filepath Options',
    })

    // content
    .addOption('-t, --text [regexes...]', {
      description: 'Content regexes. !regex excludes.',
      group: 'File Content Options',
    })
    .addOption('-n, --line-numbers', {
      description: 'Add :line:column of the first -t match.',
      negate: true,
      group: 'File Content Options',
    })

    // other
    .addOption('-a, --action [actions...]', {
      description: 'Actions to run, skipping the pick.',
      choices: [...SEARCH_ACTIONS],
    })
    .addOption('-i, --interactive', {
      description: 'Search in the prompt; -I: print the paths.',
      negate: true,
    })
  return files
}
