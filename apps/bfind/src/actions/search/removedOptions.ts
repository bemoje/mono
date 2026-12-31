const RELATIVE_IS_DEFAULT = 'paths are relative to the current working directory, which is searched, by default.'

/** The words of options that there are no longer, each with why it is to be removed. */
export const REMOVED_OPTIONS: ReadonlyMap<string, string> = new Map([
  ['-R', RELATIVE_IS_DEFAULT],
  ['--relative', RELATIVE_IS_DEFAULT],
  ['--no-relative', '-A shows full paths, and -c searches another directory.'],
])
