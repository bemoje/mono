/**
 * The globs of a query as they are written in the tags (`globsOf`): the paths that one of `include` matches and none of
 * `exclude` does, as a tool takes them (vitest's `include` and `exclude`, ESLint's `files` and `ignores`), or why the
 * query has no globs.
 */
export type TagGlobs =
  | { readonly ok: true; readonly include: readonly string[]; readonly exclude: readonly string[] }
  | { readonly ok: false; readonly reason: string }
