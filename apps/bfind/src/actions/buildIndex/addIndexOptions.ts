import type { Command } from '@bemoje/cli/Command'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'
import { includeOf } from '../../util/includeOf'
import { isWindows } from '@bemoje/os/isWindows'
import upath from 'upath'

const DIRECTORY_GLOBS = [
  '.git/',
  'node_modules/',
  '{.,}coverage/',
  '{.,}cache/',
  '{.,}dist/',
  'AppData/',
  'Application Data/',
] as const

const WINDOWS_SYSTEM_GLOBS = [
  '?:/$Recycle.Bin/',
  '?:/ProgramData/',
  '?:/System Volume Information/',
  '?:/Recovery/',
] as const

/**
 * Adds the options of a build of the index: where it walks, what it leaves out, and what it tells of. Their defaults
 * are those of bfind, which a variable and the config go before.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command has already
export function addIndexOptions<T extends Command<any, any, any, any>>(cmd: T): T {
  cmd
    .addOption('--include [globs...]', {
      group: 'Scan',
      description: 'Globs of the directories to index. --ignore leaves one out, also your home directory.',
      addsToDefault: true,
      defaultValue: [upath.normalizeSafe(getHomeDirectory())],
      defaultValueDescription: 'your home directory',
      normalizeValue: includeOf,
    })
    .addOption('--include-PATH', {
      group: 'Scan',
      description: 'Also the files directly in the directories of the PATH environment variable.',
      defaultValue: true,
    })

    .addOption('--ignore [globs...]', {
      group: 'Ignore',
      description:
        'Globs of files and directories, as in a .gitignore: a name, a path (a/b) or an absolute one. With a trailing /, directories only.',
      addsToDefault: true,
      defaultValue: [...DIRECTORY_GLOBS, ...(isWindows() ? WINDOWS_SYSTEM_GLOBS : [])],
      defaultValueDescription: `[${DIRECTORY_GLOBS.join(',')}], on Windows also [${WINDOWS_SYSTEM_GLOBS.join(',')}]`,
    })
    .addOption('--ignore-regex [regexes...]', {
      group: 'Ignore',
      description: 'Regexes of whole paths, with forward slashes: that of a directory ends in /.',
      addsToDefault: true,
    })

    .addOption('--print-scan-errors', {
      group: 'Scan',
      description: 'Tell of files and directories that cannot be read, such as for lack of rights.',
    })
    .addOption('--print-scan-ignored', {
      group: 'Scan',
      description: 'Tell of the files and directories that are ignored.',
    })
    // This is added to a command line or a preset that had root directories in
    // an earlier version. They replaced the home directory
    .addOption('--without-default-include', { hideFromHelp: true })
    // given to a build anew of an index whose presets were named: its words
    // have what those held
    .addOption('--without-default-presets', { hideFromHelp: true, hideFromConfig: true })
  return cmd
}
