/** The flags of `bfind index` of before, each with that of now. */
export const RENAMED_INDEX_FLAGS: Readonly<Record<string, string>> = {
  '--rootdirs': '--include',
  '--rootdirs-include-path': '--include-PATH',
  '--no-rootdirs-include-path': '--no-include-PATH',
}
