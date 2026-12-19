import type { DependencyHold } from './DependencyHold'
import type { RepoProvidedTag } from '../RepoProvidedTag'
import type { RepoToolFiles } from './RepoToolFiles'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { TagQuery } from '@bemoje/tags/TagQuery'

/**
 * The parts of repo.config.ts that TypeScript checks against a type: what each file is, by tags; for each tool the
 * files it works on, by tags, and for vitest what decides the result of every test. A name of a tag in them has to be one it declares or one
 * devkit provides. What the files of a tool hold stays in them: what .gitignore leaves
 * out (the tag `ignored`), where the workspaces are (the `workspaces` of the root package.json), what tsc takes in.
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
  /**
   * The dependencies that are not raised to a version, by package name: written by hand, with a reason each. A package
   * that a `patch:` resolution of the root package.json pins is held without an entry.
   */
  readonly holds: Readonly<Record<string, DependencyHold>>
  readonly tools: {
    readonly eslint: RepoToolFiles<NoInfer<Tag> | RepoProvidedTag>
    readonly prettier: RepoToolFiles<NoInfer<Tag> | RepoProvidedTag>
    readonly typescript: {
      /**
       * The tsconfig files that tsc checks, each a program: what it takes in is read from each (its `include`, or
       * TypeScript's own default, without its `exclude`).
       */
      readonly projects: readonly string[]
      /** The program that checks them: `tsc`, or `vue-tsc` to check the `.vue` files too. */
      readonly checker: 'tsc' | 'vue-tsc'
    }
    readonly vitest: {
      /**
       * The tags whose files decide the result of every test: a change in one runs all the tests. With them, the three
       * that every tool depends on decide it: repo.config.ts, the root package.json and the lock file. Prettier and tsc
       * work again on what their own caches say, so only vitest names them.
       */
      readonly configuredBy: readonly (NoInfer<Tag> | RepoProvidedTag)[]
      /** The test files, which vitest.config.ts hands to vitest and the test task works on, as a query of tags. */
      readonly tests: readonly TagQuery<NoInfer<Tag> | RepoProvidedTag>[]
      /**
       * What a run with coverage counts, which vitest.config.ts hands to vitest; the `coverage` task of devkit fails for a
       * file of them that is not covered in full.
       */
      readonly coverage: readonly TagQuery<NoInfer<Tag> | RepoProvidedTag>[]
    }
  }
}
