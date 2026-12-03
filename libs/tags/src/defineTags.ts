import type { TagDefinition } from './types/TagDefinition'
import type { Tags } from './types/Tags'

/**
 * A set of tags, typed by their names: each key is a tag, and a definition or a query that names a tag that is not one
 * of them does not compile. Nothing is checked when it runs: what is wrong with a definition is a problem
 * (`tagProblems`), never an exception.
 *
 * @example
 * ```ts
 * const tags = defineTags({
 *   ts: '**\/*.ts',
 *   test: { files: '**\/*.test.ts', what: 'a vitest suite' },
 *   published: { files: 'src/**', all: ['ts'], not: ['test'] },
 * })
 * ```
 */
export function defineTags<const Name extends string>(definitions: {
  readonly [K in Name]: TagDefinition<NoInfer<Name>>
}): Tags<Name> {
  return { definitions: definitions as Record<string, TagDefinition>, names: Object.keys(definitions) as Name[] }
}
