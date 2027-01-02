import { isWindows } from '@bemoje/os/isWindows'

/** What bfind ignored by default before, as globs of `--ignore`, on this platform. */
export const IGNORED_BY_DEFAULT_BEFORE = [
  '.git/',
  'node_modules/',
  '{.,}coverage/',
  '{.,}cache/',
  '{.,}dist/',
  'AppData/',
  'Application Data/',
  ...(isWindows() ? ['?:/$Recycle.Bin/', '?:/ProgramData/', '?:/System Volume Information/', '?:/Recovery/'] : []),
] as const
