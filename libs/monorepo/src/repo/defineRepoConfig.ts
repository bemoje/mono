import type { SemanticExtnamePrefix } from '../extname/SemanticExtnamePrefix'

/**
 * The files a tool works on, and how its result is decided: by the config files of some keys of `configFiles`, and by
 * the ignore files it honours. Globs from the root; a leading `!` excludes. What a config file of code imports decides
 * the result too, and is not named here: it is read from the imports (the import graph of `dk run`).
 *
 * @typeParam Key - The keys of `configFiles`: what `configuredBy` may name.
 * @typeParam RootFile - The config files of the root: what `ignoredBy` may name.
 */
export type RepoToolFiles<Key extends string = string, RootFile extends string = string> = {
  /** The files it works on, before what its ignore files leave out. */
  readonly files: string[]
  /**
   * The ignore files it honours, by name: paths from the root, each a config file of the root (`configFiles.root`).
   * What their patterns leave out is read from them (`readIgnoreFileGlobs`).
   */
  readonly ignoredBy: NoInfer<RootFile>[]
  /** The keys of `configFiles` whose files decide its result: a change in one means everything is worked on again. */
  readonly configuredBy: NoInfer<Key>[]
}

/** Globs from the root, as vitest takes them for its `include` and `exclude`. */
export type RepoVitestGlobs = {
  readonly include: string[]
  readonly exclude: string[]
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

/** The commands that devkit runs, each a command line with `{{variables}}` for what differs per run. */
export type DevkitCommandTemplates = {
  /** Opens a file in the editor (`dk config`), with `{{filepath}}` for its path. */
  readonly openFileInIDE: string
}

/**
 * devkit's own settings for a repo: what it does there differently from what it has built in. Each template that is
 * named takes the place of the built-in one, whole; one that is left out is the built-in one. A repo without a
 * repo.config.ts, or without this part, gets the built-in ones.
 */
export type DevkitConfig = {
  readonly templates?: {
    readonly files?: Partial<DevkitFileTemplates>
    readonly commands?: Partial<DevkitCommandTemplates>
  }
}

/**
 * The structure of a repo, as the repo.config.ts in its root declares it: every config file, what each semantic
 * extname prefix means, for each tool the files it works on and what decides its result, and devkit's own settings.
 * It is the one place of the repo's own config: the configs of the tools that are TypeScript import it, the tasks of
 * devkit (`dk run`) take their files from it, `getRepoConfigFiles` gives the config files as one list, and `dk repo`
 * prints it and what follows from it. What the files of a tool hold stays in them: what the ignore files leave out,
 * where the workspaces are (the `workspaces` of the root package.json), what tsc takes in (the tsconfig projects). What
 * a single test reads while it runs is a dependency of that test, and is declared in the test (`parseReadsComments`).
 * devkit reads it with `findRepoConfig`, which checks it (`parseRepoConfig`): what it cannot take is left out, with a
 * problem.
 *
 * @typeParam Key - The keys of `configFiles`, by what the files configure: what `configuredBy` may name.
 * @typeParam RootFile - The config files of the root: what `ignoredBy` may name.
 */
export type RepoConfig<Key extends string = string, RootFile extends string = string> = {
  /**
   * Every config file of the repo, by what it configures, as names written out (no glob): the complete list that
   * nothing has to guess with a glob of its own (`getRepoConfigFiles`). An ignore file is one of them, under what it
   * configures (.gitignore under git), and the root package.json and repo.config.ts, which every repo devkit serves
   * has, are added to them by `getConfigFileNamesByKey`, as `package` and `repo`.
   */
  readonly configFiles: {
    /** The config files of the root, as paths from the root. */
    readonly root: Readonly<Partial<Record<Key, RootFile[]>>>
    /**
     * The config files of a workspace, as paths from the folder of a workspace: in the list for each workspace (the
     * `workspaces` of the root package.json) that has the file.
     */
    readonly workspace: Readonly<Partial<Record<Key, string[]>>>
  }
  /**
   * What each semantic extname prefix of a file name (`<name>.<prefix>.<ext>`, `SemanticExtnamePrefix`) means, in a
   * few words: the README's table of them (`build-readme`). Only prefixes the tools know; one that is left out is not
   * in the table, and is a prefix all the same.
   */
  readonly semanticExtnamePrefixes: Readonly<Partial<Record<SemanticExtnamePrefix, string>>>
  readonly tools: {
    readonly eslint: RepoToolFiles<Key, RootFile>
    readonly prettier: RepoToolFiles<Key, RootFile>
    readonly knip: RepoToolFiles<Key, RootFile>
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
  /** devkit's settings, where they differ from its built-in ones (`DevkitConfig`). */
  readonly devkit?: DevkitConfig
}

/**
 * Types the default export of a repo.config.ts, and gives it back as it is: a key that a tool's `configuredBy` names
 * has to be a key of `configFiles`, and an ignore file that its `ignoredBy` names a config file of the root. It imports
 * nothing when it runs, so a config file of a tool can import repo.config.ts for nothing, and node can load it by
 * stripping its types (devkit's built bundle does, `findRepoConfig`).
 */
export function defineRepoConfig<const Key extends string, const RootFile extends string>(
  config: RepoConfig<Key, RootFile>
): RepoConfig<Key, RootFile> {
  return config
}
