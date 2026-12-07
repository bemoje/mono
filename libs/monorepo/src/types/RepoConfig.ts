import type { DevkitConfig } from './DevkitConfig'
import type { RepoPrograms } from './RepoPrograms'
import type { RepoProvidedTag } from '../RepoProvidedTag'
import type { RepoToolFiles } from './RepoToolFiles'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { TagQuery } from '@bemoje/tags/TagQuery'

/**
 * The structure of a repo, as the repo.config.ts in its root declares it: what each file is, by tags; for each tool the
 * files it works on and what decides its result, by tags; how each program is started; and devkit's own settings. It is the one place of the repo's
 * own config: the configs of the tools that are TypeScript import it, the tasks of devkit (`dk run`) take their globs
 * from it, and `dk reports repo` prints it and what follows from it. What the files of a tool hold stays in them: what
 * .gitignore leaves out (the tag `ignored`), where the workspaces are (the `workspaces` of the root package.json), what
 * tsc takes in (the tsconfig projects). What a single test reads while it runs is a dependency of that test, and is
 * declared in the test (`parseReadsComments`). devkit reads it with `findRepoConfig`, which checks it
 * (`parseRepoConfig`): what it cannot take is left out, with a problem.
 *
 * @typeParam Tag - The names of the tags it declares.
 */
export type RepoConfig<Tag extends string = string> = {
  /**
   * What each file of the repo is, as tags (`TagDefinition` of `@bemoje/tags`): a glob, a list of globs, or files,
   * any, all, not and what. A file has every tag that takes it. In a glob, `<workspace>` stands for the folders of the
   * workspaces, and `<lib>` and `<app>` for those of a lib and of an app (`getRepoTags`). The tags that devkit provides
   * (`RepoProvidedTag`) can be named as these can. Every file that git holds is to have a tag (`platform-check`).
   */
  readonly tags: { readonly [Name in Tag]: TagDefinition<NoInfer<Tag> | RepoProvidedTag> }
  readonly tools: {
    readonly eslint: RepoToolFiles<NoInfer<Tag> | RepoProvidedTag>
    readonly prettier: RepoToolFiles<NoInfer<Tag> | RepoProvidedTag>
    readonly knip: RepoToolFiles<NoInfer<Tag> | RepoProvidedTag>
    readonly typescript: {
      /**
       * The tsconfig files that tsc checks, each a program: what it takes in is read from each (its `include`, or
       * TypeScript's own default, without its `exclude`).
       */
      readonly projects: readonly string[]
      readonly configuredBy: readonly (NoInfer<Tag> | RepoProvidedTag)[]
    }
    readonly vitest: {
      readonly configuredBy: readonly (NoInfer<Tag> | RepoProvidedTag)[]
      /** The test files, which vitest.config.ts hands to vitest and the test task works on, as a query of tags. */
      readonly tests: readonly TagQuery<NoInfer<Tag> | RepoProvidedTag>[]
      /**
       * What a run with coverage counts, which vitest.config.ts hands to vitest; `missing-coverage-files` fails for a
       * file of them that is not covered in full.
       */
      readonly coverage: readonly TagQuery<NoInfer<Tag> | RepoProvidedTag>[]
    }
  }
  /**
   * How each program that devkit starts is started, by which launcher (`RepoProgram`), where it differs from the
   * built-in way (`BuiltInRepoPrograms`): a program on the PATH, the bin of an installed package, a package fetched for
   * the run, or a TypeScript file. A program is started by its name (`runRepoProgram`), never by a command line.
   */
  readonly programs?: RepoPrograms
  /** devkit's settings, where they differ from its built-in ones (`DevkitConfig`). */
  readonly devkit?: DevkitConfig
}
