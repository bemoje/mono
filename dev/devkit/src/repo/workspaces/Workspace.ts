import repo from '../../../../../repo.config.ts'
import type { AppBuildOptions } from './AppBuildOptions'
import { AppBuiltFile } from './AppBuiltFile'
import { BUILD_RECORD_FILE } from './BUILD_RECORD_FILE'
import type { BuiltKind } from './BuiltKind'
import type { ConfigProblem } from '../config/ConfigProblem'
import type { DevkitSettings } from './DevkitSettings'
import type { LibPlatform } from './LibPlatform'
import type { WorkspaceKind } from './WorkspaceKind'
import type { WorkspacePackageJson } from './WorkspacePackageJson'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { isOutsideDirectory } from '../files/isOutsideDirectory'
import { globSync } from 'glob'
import { isSourceFile } from './isSourceFile'
import { normalizePackagePath } from '../files/normalizePackagePath'
import upath from 'upath'
import { keysOf } from '@bemoje/iter/keysOf'
import { filterKeys } from '@bemoje/iter/filterKeys'

// The keys and the platforms that the check of the devkit settings accepts are
// those of the types: one that the type has and the list not, or the other way
// round, does not compile
const DEVKIT_KEYS = Object.keys({ build: true, platform: true } satisfies Record<keyof DevkitSettings, true>)
const BUILD_KEYS = keysOf({
  bundleDependencies: true,
  external: true,
  optionalImport: true,
  copy: true,
  binAliases: true,
} satisfies Record<keyof AppBuildOptions, true>)
const PLATFORMS = keysOf({ node: true, neutral: true } satisfies Record<LibPlatform, true>)
// A name that is a command on every system: no path, no space, and no dot or
// dash in front
const BIN_NAME = /^[a-z0-9][a-z0-9._-]*$/i
// The published files are read a line a rule, each trimmed, and a file with a
// star in its name is never packed
const NO_PUBLISHED_NAME = /[*\r\n]|\s$/
// The field of devkit in a package.json, and its parts, as a problem names them
const DEVKIT = 'devkit' satisfies keyof WorkspacePackageJson
const PLATFORM = `${DEVKIT}.${'platform' satisfies keyof DevkitSettings}`
const BUILD = `${DEVKIT}.${'build' satisfies keyof DevkitSettings}`

/**
 * A workspace of the monorepo: a directory with a package.json that has a name. Read one from its directory, or make one
 * from a package.json at hand: neither needs another workspace.
 *
 * A member uses only the workspace's own directory and package.json, and the repo root for paths. What needs other
 * workspaces or a heavy tool stays a function.
 * Getters read no file; methods read the disk at each call and cache nothing.
 *
 * Every path it gives is a path from the repo root, with forward slashes: the repo root is its one absolute path, and
 * one method makes a path absolute.
 *
 * This file and what it imports must not import typescript or dependency-cruiser: the eslint and vitest configs load
 * this lib on every run.
 */
export class Workspace {
  /** The package name from the workspace's package.json. */
  readonly name: string
  /** The workspace directory, from the repo root. */
  readonly path: string
  /**
   * The directory the workspace is in: that of its kind, as the repo config declares it, or whatever directory a pattern of
   * the workspaces of the root package.json names; for a workspace directly in the repo root, the name of the root's
   * own directory.
   */
  readonly origin: string
  /** The parsed package.json of the workspace, with the settings of devkit. */
  readonly packageJson: WorkspacePackageJson
  /** The repo root, absolute, with forward slashes. */
  readonly root: string

  /**
   * Reads the workspace in a directory, resolved against the repo root (that of the cwd).
   *
   * @returns Undefined when its package.json has no name.
   */
  static read(dirpath: string): Workspace | undefined {
    const absoluteRoot = upath.resolve(getRepoRootDirpath())
    const path = upath.relative(absoluteRoot, upath.resolve(absoluteRoot, dirpath))
    // Its settings for devkit are checked where they are read
    const packageJson = fs.readJsonSync(
      upath.join(absoluteRoot, path, repo.workspace.packageJson)
    ) as WorkspacePackageJson
    return packageJson.name ? new Workspace({ path, root: absoluteRoot, packageJson }) : undefined
  }

  /**
   * A workspace from a package.json at hand, with no file read.
   *
   * @throws If the package.json has no name.
   */
  constructor(options: {
    /** The workspace directory, absolute or from the repo root (not resolved against the cwd). */
    path: string
    root: string
    packageJson: WorkspacePackageJson
  }) {
    const { root, path, packageJson } = options
    this.root = upath.normalizeTrim(root)
    this.path = upath.isAbsolute(path) ? upath.relative(this.root, path) : upath.normalizeTrim(path)
    this.origin = upath.basename(upath.dirname(this.absolute(this.path)))
    this.packageJson = packageJson
    if (!packageJson.name) {
      throw new Error(`${this.packageJsonPath} has no name, so the directory is no workspace.`)
    }
    this.name = packageJson.name
  }

  /**
   * Lib, app or dev: directly in the directory of its kind, else undefined. Told by the whole path of its directory and not
   * by the name, which for a workspace in the root is the root's own directory name.
   */
  get kind(): WorkspaceKind | undefined {
    const directory = upath.dirname(this.path)
    return keysOf(repo.kinds).find((kind) => {
      return repo.kinds[kind] === directory
    })
  }

  /** Its kind when it is built and published, a lib or an app; undefined for a dev workspace or one of no kind. */
  get builtKind(): BuiltKind | undefined {
    const kind = this.kind
    return kind === 'dev' ? undefined : kind
  }

  /** Whether its package.json says it is private: then it is not published. */
  get isPrivate(): boolean {
    return this.packageJson.private === true
  }

  /** The directory that holds its source. */
  get srcDir(): string {
    return upath.join(this.path, repo.workspace.src)
  }

  /** The tests directory beside src: its test files, and what only they use. */
  get testsDir(): string {
    return upath.join(this.path, repo.workspace.tests)
  }

  /** The examples directory beside src. */
  get examplesDir(): string {
    return upath.join(this.path, repo.workspace.examples)
  }

  /** Its package.json. */
  get packageJsonPath(): string {
    return upath.join(this.path, repo.workspace.packageJson)
  }

  /** The dist directory in its own directory: where a build is made and checked before it is moved as the finished one. */
  get buildDir(): string {
    return upath.join(this.path, repo.workspace.build)
  }

  /** The directory of its finished build: its path, in the dist directory of the repo. */
  get distDir(): string {
    return upath.join(repo.root.dist, this.path)
  }

  /** Its entry file, by its kind as the repo config declares it: that of a lib when it has none. */
  get entryPoint(): string {
    return upath.join(this.srcDir, repo.workspace.entry[this.kind ?? 'lib'])
  }

  /** A path from the repo root (one of the members), as an absolute path, for what touches the disk. */
  absolute(path: string): string {
    return upath.join(this.root, path)
  }

  /**
   * What its package.json sets for devkit, checked. It never throws: an unknown key or a value of
   * the wrong form is left out, and is a problem that names the workspace and the key.
   */
  get devkitSettings(): { settings: DevkitSettings; problems: ConfigProblem[] } {
    const file = this.packageJsonPath
    const problems: ConfigProblem[] = []
    const problem = (key: string, text: string) => {
      return problems.push({ file, key, message: `${file} (${this.name}): ${text}` })
    }
    // The known keys of an object, each unknown one a problem. Undefined when
    // it is not an object.
    const objectAt = (
      value: unknown,
      key: string,
      known: readonly string[]
    ): Record<string, unknown> | undefined => {
      if (value === undefined) {
        return {}
      }
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        problem(key, `${key} has to be an object.`)
        return undefined
      }
      return filterKeys(value as Record<string, unknown>, (name) => {
        if (!known.includes(name)) {
          problem(
            `${key}.${name}`,
            `${key}.${name} is unknown to this version of devkit, which leaves it out. It knows: ${known.join(', ')}.`
          )
        }
        return known.includes(name)
      })
    }

    const settings: DevkitSettings = {}
    const devkit = objectAt(this.packageJson.devkit, DEVKIT, DEVKIT_KEYS) ?? {}
    const platform = devkit.platform
    if (PLATFORMS.includes(platform as LibPlatform)) {
      settings.platform = platform as LibPlatform
    } else if (platform !== undefined) {
      problem(
        PLATFORM,
        `${PLATFORM} is ${JSON.stringify(platform)}, which is not a platform. It knows: ${PLATFORMS.join(', ')}.`
      )
    }

    const build = objectAt(devkit.build, BUILD, BUILD_KEYS)
    if (build && devkit.build !== undefined) {
      const checked: Partial<AppBuildOptions> = {}
      for (const key of BUILD_KEYS.filter((name) => {
        return build[name] !== undefined
      })) {
        const value = build[key]
        if (key === 'bundleDependencies') {
          if (typeof value === 'boolean') {
            checked.bundleDependencies = value
          } else {
            problem(`${BUILD}.${key}`, `${BUILD}.${key} has to be true or false.`)
          }
        } else if (
          Array.isArray(value) &&
          value.every((item) => {
            return typeof item === 'string'
          })
        ) {
          checked[key] = value
        } else {
          problem(`${BUILD}.${key}`, `${BUILD}.${key} has to be a list of strings.`)
        }
      }
      // Each item of a list that may not be used is left out, and is a
      // problem that says why
      const leaveOut = (key: 'copy' | 'binAliases', whyNot: (item: string) => string | undefined) => {
        checked[key] &&= checked[key].filter((item) => {
          const why = whyNot(item)
          if (why) {
            problem(`${BUILD}.${key}`, `${BUILD}.${key}: "${item}" ${why}`)
          }
          return !why
        })
      }
      leaveOut('copy', createWhyNotCopied(upath.basename(this.path)))
      leaveOut('binAliases', (alias) => {
        return whyNoBinAlias(alias, upath.basename(this.path))
      })
      settings.build = checked
    }
    return { settings, problems }
  }

  /** The platform it declares, or undefined, with the problems of that part of its settings. */
  get platform(): { platform: LibPlatform | undefined; problems: ConfigProblem[] } {
    const { settings, problems } = this.devkitSettings
    return {
      platform: settings.platform,
      problems: problems.filter(({ key }) => {
        return key === DEVKIT || key === PLATFORM
      }),
    }
  }

  /** How an app is built, with defaults for what is not set, and the problems of that part of its settings. */
  get buildOptions(): { options: AppBuildOptions; problems: ConfigProblem[] } {
    const { settings, problems } = this.devkitSettings
    const build = settings.build ?? {}
    return {
      options: {
        bundleDependencies: build.bundleDependencies ?? false,
        external: build.external ?? [],
        optionalImport: build.optionalImport ?? [],
        copy: (build.copy ?? []).map(normalizePackagePath),
        binAliases: build.binAliases ?? [],
      },
      problems: problems.filter(({ key }) => {
        return key === DEVKIT || key.startsWith(BUILD)
      }),
    }
  }

  /** Reads all TypeScript files of its source directory, sorted; none in node_modules. */
  files(): string[] {
    return globSync(`${this.srcDir}/**/*.{${repo.extnames.ts.join(',')}}`, {
      cwd: this.root,
      ignore: `**/${repo.root.nodeModules}/**`,
      posix: true,
    }).sort()
  }

  /** Reads its source files: those whose name has no semantic extname prefix. */
  sourceFiles(): string[] {
    return this.files().filter((filepath) => {
      return isSourceFile(filepath)
    })
  }
}

// Says why an entry of the files to copy is not copied. Each entry it lets
// through takes the file it lands on.
function createWhyNotCopied(dirname: string): (entry: string) => string | undefined {
  // In lower case: Windows and macOS keep two names that differ in case alone
  // as one file
  const written = new Set(
    [
      AppBuiltFile.bundle(dirname),
      AppBuiltFile.sourceMap(dirname),
      AppBuiltFile.bin(dirname),
      repo.workspace.packageJson,
      repo.workspace.readme,
      BUILD_RECORD_FILE,
    ].map((file) => {
      return file.toLowerCase()
    })
  )
  const taken = new Set<string>()
  return (entry) => {
    const path = normalizePackagePath(entry)
    if (isOutsideDirectory(path)) {
      return "is not a relative path to a file inside the app's directory, so the build does not copy it."
    }
    if (NO_PUBLISHED_NAME.test(path)) {
      return 'holds a `*` or a line break, or ends in a space: npm cannot publish it by that name, so the build does not copy it.'
    }
    const target = path.toLowerCase()
    // What the build writes is in the build directory itself, so nothing can go
    // under it either
    if (written.has(target.split('/')[0])) {
      return 'is where the build writes a file of its own, so the build does not copy it.'
    }
    if (taken.has(target)) {
      return 'is the same file as an entry before it, so the build does not copy it twice.'
    }
    taken.add(target)
    return
  }
}

function whyNoBinAlias(alias: string, dirname: string): string | undefined {
  if (!BIN_NAME.test(alias)) {
    return 'is no name of a bin: letters, digits, ".", "_" and "-", a letter or digit first.'
  }
  return alias === dirname ? "is the name of the app's directory, which is its bin already." : undefined
}
