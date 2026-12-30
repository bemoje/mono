import type { TagDefinition } from './TagDefinition'

/**
 * A set of tags: the definitions, and the names of the tags. What every other function of the lib takes.
 *
 * @template Name - The names of the tags: a query that names another one does not compile.
 */
export type Tags<Name extends string = string> = {
  readonly definitions: Readonly<Record<string, TagDefinition<string>>>
  readonly names: readonly Name[]
}
