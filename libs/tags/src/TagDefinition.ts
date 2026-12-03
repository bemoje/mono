/**
 * What a tag is: a glob, a list of globs, or an object of `files` (the same), `any`, `all` and `not` (names of other
 * tags) and `what` (what it means, in one line, for a reader).
 *
 * The list of `files` is read for a path the way a .gitignore is read: in order, each glob that matches decides, a later
 * one over an earlier one, and a glob with `!` in front takes the path out again
 * (`['.changeset/*.md', '!.changeset/README.md']`). The tag has the paths of its `files` and of the tags of `any` (every
 * path, when it has neither), of those only the ones every tag of `all` has, and of those the ones no tag of `not` has.
 * A tag that says none of them has no path, and is a problem (`tagProblems`). Globs are minimatch's, with `dot: true`.
 *
 * @typeParam Name - The names of the tags that `any`, `all` and `not` may name.
 */
export type TagDefinition<Name extends string = string> =
  | string
  | readonly string[]
  | {
      readonly files?: string | readonly string[]
      readonly any?: readonly Name[]
      readonly all?: readonly Name[]
      readonly not?: readonly Name[]
      readonly what?: string
    }
