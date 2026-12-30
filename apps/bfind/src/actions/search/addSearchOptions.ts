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
      description:
        "Globs that each must match the file path: a plain word anywhere in it, one with wildcards (src/*.ts) to its end, at any depth unless absolute. None with ! may match: '!test', quoted in bash. In the prompt, a word typed before any option is one too.",
      group: 'Filepath Options',
    })
    .addOption('-b, --basename [globs...]', {
      description: "Globs of the file name, as those of -f the path: -b '*.test.ts' '!e2e'.",
      group: 'Filepath Options',
    })
    .addOption('-e, --ext [exts...]', {
      description:
        "Search only files with these extensions, with or without the dot: ts tsx .json. Not those with !: '!json'.",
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
        "Regexes that each must match file content: plain, which match the case, or /regex/flags (/x/i ignores it; \\/x/i in Git Bash). ^ and $ are the ends of a line; \\s for a space. No file that one with ! matches: '!foo'.",
      group: 'File Content Options',
    })

    // other
    .addOption('-a, --action [actions...]', {
      description: 'Preset actions, skipping pick action prompt. See also defaultActions in config.',
      choices: [...SEARCH_ACTIONS],
    })
  return files
}
