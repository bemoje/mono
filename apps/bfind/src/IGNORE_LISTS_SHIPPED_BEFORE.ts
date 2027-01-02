import { isWindows } from '@bemoje/os/isWindows'

/**
 * The directories that bfind ignored by default in earlier versions, by name and by path, in the form of the lists that
 * a config had then. It is used only to move a config and an index from those versions.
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
