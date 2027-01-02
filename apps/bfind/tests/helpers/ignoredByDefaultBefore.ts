import { isWindows } from '@bemoje/os/isWindows'

/** The globs that bfind ignored by default in earlier versions on this platform, in the form that `--ignore` takes. */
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
