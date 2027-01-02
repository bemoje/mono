import type { Command } from '@bemoje/cli/Command'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'
import { isWindows } from '@bemoje/os/isWindows'
import upath from 'upath'

const WINDOWS_SYSTEM_GLOBS = [
  '?:/$Recycle.Bin',
  '?:/ProgramData',
  '?:/System Volume Information',
  '?:/Recovery',
] as const

/**
 * Adds the options of a build of the index: where it walks, what it leaves out, and what it tells of. Their defaults
 * are those of bfind, which a variable and the config go before.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command has already
export function addIndexOptions<T extends Command<any, any, any, any>>(cmd: T): T {
  cmd
    .addOption('--rootdirs [globs...]', {
      group: 'Scan',
      description:
        'The directories to index, as globs: a path is one too, unless its name has glob syntax, as `[1]`.',
      defaultValue: [upath.normalizeSafe(getHomeDirectory())],
      defaultValueDescription: 'your home directory',
    })
    .addOption('--rootdirs-include-path', {
      group: 'Scan',
      description: 'Also the files directly in the directories of PATH, not those below them.',
      defaultValue: true,
    })

    .addOption('--ignore-dirpaths-regex [regexes...]', {
      group: 'Ignore',
      description: 'Regexes of directory paths.',
      addsToDefault: true,
    })
    .addOption('--ignore-dirpaths-glob [globs...]', {
      group: 'Ignore',
      description: 'Globs of directory paths.',
      addsToDefault: true,
      defaultValue: isWindows() ? [...WINDOWS_SYSTEM_GLOBS] : [],
      defaultValueDescription: `[${WINDOWS_SYSTEM_GLOBS.join(',')}] on Windows`,
    })
    .addOption('--ignore-dirnames-regex [regexes...]', {
      group: 'Ignore',
      description: 'Regexes of directory names.',
      addsToDefault: true,
    })
    .addOption('--ignore-dirnames-glob [globs...]', {
      group: 'Ignore',
      description: 'Globs of directory names.',
      addsToDefault: true,
      defaultValue: [
        '.git',
        'node_modules',
        '{.,}coverage',
        '{.,}cache',
        '{.,}dist',
        'AppData',
        'Application Data',
      ],
    })
    .addOption('--ignore-filepaths-regex [regexes...]', {
      group: 'Ignore',
      description: 'Regexes of file paths.',
      addsToDefault: true,
    })
    .addOption('--ignore-filepaths-glob [globs...]', {
      group: 'Ignore',
      description: 'Globs of file paths.',
      addsToDefault: true,
    })
    .addOption('--ignore-filenames-regex [regexes...]', {
      group: 'Ignore',
      description: 'Regexes of file names.',
      addsToDefault: true,
    })
    .addOption('--ignore-filenames-glob [globs...]', {
      group: 'Ignore',
      description: 'Globs of file names.',
      addsToDefault: true,
    })
    .addOption('--ignore-file-extensions-regex [regexes...]', {
      group: 'Ignore',
      description: 'Regexes of file extensions, without the dot.',
      addsToDefault: true,
    })
    .addOption('--ignore-file-extensions-glob [globs...]', {
      group: 'Ignore',
      description: 'Globs of file extensions, without the dot.',
      addsToDefault: true,
    })

    .addOption('--print-scan-errors', {
      group: 'Scan',
      description: 'Tell of files and directories that cannot be read, as by lack of rights.',
    })
    .addOption('--print-scan-ignored', {
      group: 'Scan',
      description: 'Tell of the files and directories that are ignored.',
    })
    // given to a build anew of an index whose presets were named: its words
    // have what those held
    .addOption('--without-default-presets', { hideFromHelp: true, hideFromConfig: true })
  return cmd
}
