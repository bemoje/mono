/**
 * One argument of a query of tags: a tag's name (the paths it has), the name with `!` in front (the paths it has not),
 * or a group: `{ or: [...] }` the paths that any of its arguments selects (`or`), `{ and: [...] }` those that all of
 * them select (`and`), for use inside `or`. Several arguments, as functions take them, select what all of them select.
 * There is no more to the language: no wildcard over the names of tags, and `!` only in front of a name.
 *
 * @example
 * ```ts
 * filesTagged(index, 'ts', '!test', or('source', 'config'))
 * ```
 */
export type TagQuery<Name extends string = string> =
  Name | `!${Name}` | { readonly or: readonly TagQuery<Name>[] } | { readonly and: readonly TagQuery<Name>[] }
