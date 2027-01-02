import { isWindows } from '@bemoje/os/isWindows'

/**
 * The directories that bfind ignored by default before, by name and by path, as the lists of a config of then held
 * them. Only the moves of a config and of an index of before use them.
 */
export const IGNORE_LISTS_SHIPPED_BEFORE = {
  ignoreDirnamesGlob: [
    '.git',
    'node_modules',
    '{.,}coverage',
    '{.,}cache',
    '{.,}dist',
    'AppData',
    'Application Data',
  ],
  ignoreDirpathsGlob: isWindows()
    ? ['?:/$Recycle.Bin', '?:/ProgramData', '?:/System Volume Information', '?:/Recovery']
    : [],
} as const
