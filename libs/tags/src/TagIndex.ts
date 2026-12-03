import type { Tags } from './Tags'

/**
 * A list of paths, each tagged once (`indexTags`): what the functions that answer about many paths read.
 *
 * @typeParam Name - The names of the tags.
 */
export type TagIndex<Name extends string = string> = {
  readonly tags: Tags<Name>
  /** The paths, each once, in the order they were given. */
  readonly paths: readonly string[]
  /** For each tag, the paths that have it. */
  readonly byTag: ReadonlyMap<Name, ReadonlySet<string>>
}
