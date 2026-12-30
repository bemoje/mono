import type { TagDefinition } from './types/TagDefinition'
import type { Tags } from './types/Tags'
import type * as example from '../examples/defineTags.example'

/**
 * A set of tags, typed by their names: each key is a tag, and a definition or a query that names a tag that is not
 * one of them does not compile. Nothing is checked when it runs: what is wrong with a definition is listed among
 * the problems of the set, never thrown.
 *
 * @see {@link example}
 */
export function defineTags<const Name extends string>(definitions: {
  readonly [K in Name]: TagDefinition<NoInfer<Name>>
}): Tags<Name> {
  return { definitions: definitions as Record<string, TagDefinition>, names: Object.keys(definitions) as Name[] }
}
