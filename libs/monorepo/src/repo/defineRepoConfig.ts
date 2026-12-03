import type { RepoPrograms } from '../run/RepoProgram'
import type { RepoProvidedTag } from './RepoProvidedTag'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { TagQuery } from '@bemoje/tags/TagQuery'

/**
 * A tool's files and what decides its result, by tags: a query of the files it works on (`TagQuery`, `'!ignored'` for
 * what .gitignore leaves out), and the tags whose files are its config, so that a change in one means everything is
 * worked on again. What a config file of code imports decides the result too, and is not named here: it is read from
 * the imports (the import graph of `dk run`).
 *
 * @typeParam Name - The names of the tags: those the config declares and those devkit provides (`RepoProvidedTag`).
 */
export type RepoToolFiles<Name extends string = string> = {
  /** The files it works on, as a query of tags. */
  readonly files: readonly TagQuery<Name>[]
  /** The tags whose files decide its result. */
  readonly configuredBy: readonly Name[]
}

/**
 * The templates of the files that devkit writes for a new lib (`dk create-libs-workspace`), with `{{libraryName}}`
 * where the lib's name goes: a text file as the array of its lines, a JSON file as the value it holds. Each one that
 * devkit has built in has the path of its file in the lib.
 */
export type DevkitFileTemplates = {
  /** package.json, with `{{libraryName}}` for its name. */
  readonly packageJson: Record<string, unknown>
  /** tsup.config.mjs. */
  readonly tsup: string[]
  /** README.md, with `{{libraryName}}`, and the markers that build-readme writes the lib's exports between. */
  readonly readmeMd: string[]
  /** tsconfig.json. */
  readonly tsconfigJson: Record<string, unknown>
  /** src/index.ts, which fix-index-ts rewrites. */
  readonly indexTs: string[]
}

/**
 * devkit's own settings for a repo: what it does there differently from what it has built in. Each template that is
 * named takes the place of the built-in one, whole; one that is left out is the built-in one. A repo without a
 * repo.config.ts, or without this part, gets the built-in ones. How a program is started is no setting of devkit's
 * but of the repo (`programs`).
 */
export type DevkitConfig = {
  readonly templates?: {
    readonly files?: Partial<DevkitFileTemplates>
  }
}

/**
 * The structure of a repo, as the repo.config.ts in its root declares it: what each file is, by tags; for each tool the
 * files it works on and what decides its result, by tags; how each program is started; and devkit's own settings. It is the one place of the repo's
 * own config: the configs of the tools that are TypeScript import it, the tasks of devkit (`dk run`) take their globs
 * from it, and `dk repo` prints it and what follows from it. What the files of a tool hold stays in them: what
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

/**
 * Types the default export of a repo.config.ts, and gives it back as it is: the names of its tags are the keys of
 * `tags`, and a definition, a query or a `configuredBy` that names a tag that is neither one of them nor one devkit
 * provides (`RepoProvidedTag`) does not compile. It imports nothing when it runs, so a config file of a tool can import
 * repo.config.ts for nothing, and node can load it by stripping its types (devkit's built bundle does,
 * `findRepoConfig`). A query's `or` is written `{ or: [...] }`, which needs no import.
 */
export function defineRepoConfig<const Tag extends string>(config: RepoConfig<Tag>): RepoConfig<Tag> {
  return config
}
