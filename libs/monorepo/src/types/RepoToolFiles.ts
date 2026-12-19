import type { TagQuery } from '@bemoje/tags/TagQuery'

/**
 * The files a tool works on, by tags: a query (`TagQuery`, `'!ignored'` for what .gitignore leaves out). The tool's own
 * cache decides which of them it works on again.
 *
 * @typeParam Name - The names of the tags: those the config declares and those devkit provides (`RepoProvidedTag`).
 */
export type RepoToolFiles<Name extends string = string> = {
  /** The files it works on, as a query of tags. */
  readonly files: readonly TagQuery<Name>[]
}
