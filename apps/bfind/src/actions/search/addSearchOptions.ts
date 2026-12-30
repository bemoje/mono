import type { Command } from '@bemoje/cli/Command'
import { SEARCH_ACTIONS } from './prompt/SearchAction'

/**
 * Adds the options of `bfind files` that say what is searched and what is done with what is found: those that the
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
      description: 'Search only this directory.',
      implicitValue: '.',
      group: 'Filepath Options',
    })
    .addOption('-R, --relative', {
      description: 'Relative paths; search only the cwd.',
      group: 'Filepath Options',
    })

    // content
    .addOption('-t, --text [regexes...]', {
      description: 'Content regexes. !regex excludes.',
      group: 'File Content Options',
    })

    // other
    .addOption('-a, --action [actions...]', {
      description: 'Actions to run, skipping the pick.',
      choices: [...SEARCH_ACTIONS],
    })
  return files
}
