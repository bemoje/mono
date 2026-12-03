import type { SemanticExtnamePrefix } from '../util/SemanticExtnamePrefix'

/**
 * The files a tool works on, and how its result is decided: by the config files of some keys of `configFiles`, by the
 * ignore files it honours, and by files that are not config but that its result depends on. Globs from the root; a
 * leading `!` excludes.
 */
export type RepoToolFiles<Key extends string = string> = {
  /** The files it works on, before what its ignore files leave out. */
  readonly files: string[]
  /** The ignore files it honours, by their key in `ignoreFiles`. */
  readonly ignoredBy: IgnoreFileKey[]
  /** The keys of `configFiles` whose files decide its result: a change in one means everything is worked on again. */
  readonly configuredBy: NoInfer<Key>[]
  /** Files that are no config but decide its result too, such as the source of a plugin that is loaded from the repo. */
  readonly dependsOn?: string[]
}

/** The ignore files a repo relies on, by the tool that reads each. */
export type IgnoreFileKey = 'git' | 'prettier'

/** Globs from the root, as vitest takes them for its `include` and `exclude`. */
export type RepoVitestGlobs = {
  readonly include: string[]
  readonly exclude: string[]
}

/**
 * The structure of a repo, as the repo.config.ts in its root declares it: every config file, what each semantic
 * extname prefix means, and for each tool the files it works on and what decides its result. The configs of the tools
 * that are TypeScript import it, the tasks of devkit (`dk run`) take their files from it, and `getRepoConfigFiles`
 * gives the config files as one list. What the files of a tool hold stays in them: what the ignore files leave out,
 * where the workspaces are (the `workspaces` of the root package.json), what tsc takes in (the tsconfig projects). What
 * a single test reads while it runs is a dependency of that test, and is declared in the test (`parseReadsComments`).
 *
 * @typeParam Key - The keys of `configFiles`, by what the files configure: what `configuredBy` may name.
 */
export type RepoConfig<Key extends string = string> = {
  /**
   * Every config file of the repo, by what it configures, as names written out (no glob): the complete list that
   * nothing has to guess with a glob of its own (`getRepoConfigFiles`). The ignore files are in `ignoreFiles`, and the
   * root package.json and repo.config.ts, which every repo devkit serves has, are added by `getRepoConfigFiles`.
   */
  readonly configFiles: {
    /** The config files of the root, as paths from the root. */
    readonly root: Readonly<Partial<Record<Key, string[]>>>
    /**
     * The config files of a workspace, as paths from the folder of a workspace: in the list for each workspace (the
     * `workspaces` of the root package.json) that has the file.
     */
    readonly workspace: Readonly<Partial<Record<Key, string[]>>>
  }
  /**
   * The ignore files the repo relies on, as paths from the root. They are written by hand and are the one place that
   * says what each tool leaves out; what needs their patterns reads them (`readIgnoreFileGlobs`), and eslint.config.ts
   * hands them to ESLint. They are config files of the key they are named by.
   */
  readonly ignoreFiles: Readonly<Record<IgnoreFileKey, string>>
  /**
   * What each semantic extname prefix of a file name (`<name>.<prefix>.<ext>`, `SemanticExtnamePrefix`) means, in a
   * few words: the README's table of them (`build-readme`). One for each prefix the tools know, and no other.
   */
  readonly semanticExtnamePrefixes: Readonly<Record<SemanticExtnamePrefix, string>>
  readonly tools: {
    readonly eslint: RepoToolFiles<Key>
    readonly prettier: RepoToolFiles<Key>
    readonly knip: RepoToolFiles<Key>
    readonly typescript: {
      /**
       * The tsconfig files that tsc checks, each a program: what it takes in is read from each (its `include`, or
       * TypeScript's own default, without its `exclude`).
       */
      readonly projects: string[]
      readonly configuredBy: NoInfer<Key>[]
    }
    readonly vitest: {
      readonly configuredBy: NoInfer<Key>[]
      /** The test files, which vitest.config.ts hands to vitest and the test task works on. */
      readonly tests: RepoVitestGlobs
      /**
       * What a run with coverage counts, which vitest.config.ts hands to vitest; `missing-coverage-files` fails for a
       * file of them that is not covered in full.
       */
      readonly coverage: RepoVitestGlobs
    }
  }
}

/**
 * Types the default export of a repo.config.ts, and gives it back as it is: a key that a tool's `configuredBy` names
 * has to be a key of `configFiles`. It imports nothing when it runs, so a config file of a tool can import
 * repo.config.ts for nothing, and node can load it by stripping its types (devkit's built bundle does,
 * `loadRepoConfig`).
 */
export function defineRepoConfig<const Key extends string>(config: RepoConfig<Key>): RepoConfig<Key> {
  return config
}
