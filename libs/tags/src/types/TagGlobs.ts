/**
 * The globs of a query as they are written in the tags: the paths that a glob to include matches and none to
 * exclude does, as the config of a tool takes them, or why the query has no globs.
 */
export type TagGlobs =
  | { readonly ok: true; readonly include: readonly string[]; readonly exclude: readonly string[] }
  | { readonly ok: false; readonly reason: string }
