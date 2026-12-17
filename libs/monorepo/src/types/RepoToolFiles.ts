import type { TagQuery } from '@bemoje/tags/TagQuery'

/**
 * A tool's files and what decides its result, by tags: a query of the files it works on (`TagQuery`, `'!ignored'` for
 * what .gitignore leaves out), and the tags whose files are its config, so that a change in one means everything is
 * worked on again. What a config file of code imports decides the result too, and is not named here: it is read from
 * the imports (the import graph that selects the tests).
 *
 * @typeParam Name - The names of the tags: those the config declares and those devkit provides (`RepoProvidedTag`).
 */
export type RepoToolFiles<Name extends string = string> = {
  /** The files it works on, as a query of tags. */
  readonly files: readonly TagQuery<Name>[]
  /** The tags whose files decide its result. */
  readonly configuredBy: readonly Name[]
}
