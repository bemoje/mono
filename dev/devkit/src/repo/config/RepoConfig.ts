import type { DependencyHold } from './DependencyHold'
import type { RepoProvidedTag } from './RepoProvidedTag'
import type { RepoToolFiles } from './RepoToolFiles'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { TagQuery } from '@bemoje/tags/TagQuery'

/**
 * The parts of the repo config that TypeScript checks against a type: what each file is, by tags; for each tool the
 * files it works on, by tags, and for vitest what decides the result of every test. A name of a tag in them has to be one it declares or one
 * devkit provides. What the files of a tool hold stays in them: what .gitignore leaves
 * out, where the workspaces are (the list in the root package.json), what tsc takes in.
 *
 * @template Tag - The names of the tags it declares.
 */
export type RepoConfig<Tag extends string = string> = {
  /**
   * What each file of the repo is, as tags: a glob, a list of globs, or files,
   * any, all, not and what. A file has every tag that takes it. In a glob, `<workspace>` stands for the folders of the
   * workspaces, and `<lib>` and `<app>` for those of a lib and of an app. The tags that devkit provides
   * can be named as these can. Every file that git holds is to have a tag, which the platform check sees to.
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
       * The tsconfig files that tsc checks, each a program: what it takes in is read from each (what it includes, or
       * TypeScript's own default, without what it excludes).
       */
      readonly projects: readonly string[]
      /** The program that checks them: the TypeScript compiler, or the one of Vue to check the `.vue` files too. */
      readonly checker: 'tsc' | 'vue-tsc'
    }
    readonly vitest: {
      /**
       * The tags whose files decide the result of every test: a change in one runs all the tests. With them, the three
       * that every tool depends on decide it: the repo config, the root package.json and the lock file.
       * Prettier and tsc work again on what their own caches say, so only vitest names them.
       */
      readonly configuredBy: readonly (NoInfer<Tag> | RepoProvidedTag)[]
      /** The test files, which vitest is handed and the test task works on, as a query of tags. */
      readonly tests: readonly TagQuery<NoInfer<Tag> | RepoProvidedTag>[]
      /**
       * What a run with coverage counts, which vitest is handed; the coverage task of devkit fails for a
       * file of them that is not covered in full.
       */
      readonly coverage: readonly TagQuery<NoInfer<Tag> | RepoProvidedTag>[]
    }
  }
}
