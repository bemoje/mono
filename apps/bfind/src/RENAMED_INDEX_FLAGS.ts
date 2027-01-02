/** The flags that `bfind index` had in an earlier version, each with the flag that replaces it. */
export const RENAMED_INDEX_FLAGS: Readonly<Record<string, string>> = {
  '--rootdirs': '--include',
  '--rootdirs-include-path': '--include-PATH',
  '--no-rootdirs-include-path': '--no-include-PATH',
}
