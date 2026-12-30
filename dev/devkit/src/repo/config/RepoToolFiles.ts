import type { TagQuery } from '@bemoje/tags/TagQuery'

/**
 * The files a tool works on, by tags: a query, in which a `!` in front of a tag leaves out its files. The tool's own
 * cache decides which of them it works on again.
 *
 * @template Name - The names of the tags: those the config declares and those devkit provides.
 */
export type RepoToolFiles<Name extends string = string> = {
  /** The files it works on, as a query of tags. */
  readonly files: readonly TagQuery<Name>[]
}
