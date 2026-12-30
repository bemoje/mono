/**
 * What a tag is: a glob, a list of globs, or an object, which can also be made of other tags.
 *
 * The list of files is read for a path the way a .gitignore is read: in order, each glob that matches decides, a
 * later one over an earlier one, and a glob with `!` in front takes the path out again
 * (`['.changeset/*.md', '!.changeset/README.md']`). The tag has the paths of its files and of the tags in its
 * `'any'` (every path, when it has neither), of those only the ones every tag in its `'all'` has, and of those the
 * ones no tag in its `'not'` has. A tag that says none of them has no path, and is a problem. Globs are minimatch's, with
 * `dot: true`.
 *
 * @template Name - The names of the other tags that a tag may be made of.
 */
export type TagDefinition<Name extends string = string> =
  | string
  | readonly string[]
  | {
      /** A glob or a list of globs. */
      readonly files?: string | readonly string[]
      /** Other tags whose paths it has too. */
      readonly any?: readonly Name[]
      /** Other tags that each of its paths must have. */
      readonly all?: readonly Name[]
      /** Other tags that none of its paths may have. */
      readonly not?: readonly Name[]
      /** What the tag means, in one line, for a reader. */
      readonly what?: string
    }
