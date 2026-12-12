import type { AppBuildOptions } from './types/AppBuildOptions'
import { BuiltPackageFile } from './BuiltPackageFile'
import type { ConfigProblem } from './types/ConfigProblem'
import type { DevkitSettings } from './types/DevkitSettings'
import type { LibPlatform } from './types/LibPlatform'
import { RepoFolder } from './RepoFolder'
import { TS_EXTENSIONS } from './TS_EXTENSIONS'
import { WorkspaceEntryFile } from './WorkspaceEntryFile'
import { WorkspaceFolder } from './WorkspaceFolder'
import { WorkspaceKind } from './WorkspaceKind'
import type { WorkspacePackageJson } from './types/WorkspacePackageJson'
import { braceOfExtnames } from './braceOfExtnames'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { globSync } from 'glob'
import { isSourceFile } from './isSourceFile'
import upath from 'upath'

// The keys and the platforms that the check of the devkit settings accepts are those of the types: one that the type
// has and the list not, or the other way round, does not compile
const DEVKIT_KEYS = Object.keys({ build: true, platform: true } satisfies Record<keyof DevkitSettings, true>)
const BUILD_KEYS = Object.keys({
  bundleDependencies: true,
  external: true,
  optionalImport: true,
  copy: true,
} satisfies Record<keyof AppBuildOptions, true>) as (keyof AppBuildOptions)[]
const PLATFORMS = Object.keys({ node: true, neutral: true } satisfies Record<LibPlatform, true>) as LibPlatform[]
// The field of devkit in a package.json, and its parts, as a problem names them
const DEVKIT = 'devkit' satisfies keyof WorkspacePackageJson
const PLATFORM = `${DEVKIT}.${'platform' satisfies keyof DevkitSettings}`
const BUILD = `${DEVKIT}.${'build' satisfies keyof DevkitSettings}`

/**
 * A workspace of the monorepo: a folder with a package.json that has a name. Create one with
 * `Workspace.read(dirpath, root)`, or `new Workspace({ path, root, packageJson })`: neither needs another workspace.
 *
 * A member uses only the workspace's own folder and package.json, and the repo root for paths. What needs other
 * workspaces or a heavy tool stays a function that takes workspaces (`getWorkspaces`, `getWorkspaceExports`...).
 * Getters read no file; methods read the disk at each call and cache nothing.
 *
 * Every path it gives is a path from the repo root, with forward slashes: `root` is its one absolute path, and
 * `absolute(path)` makes one absolute.
 *
 * This file and what it imports must not import typescript or dependency-cruiser: the eslint and vitest configs load
 * this lib on every run.
 */
export class Workspace {
  /** The package name from the workspace's package.json. */
  readonly name: string
  /** The workspace folder, e.g. 'libs/string'. */
  readonly path: string
  /**
   * The folder the workspace is in: 'libs' or 'apps' in this repo, or whatever folder a `workspaces` pattern of the
   * root package.json names; for a workspace directly in the repo root, the name of the root's own folder.
   */
  readonly origin: (typeof WorkspaceKind)[WorkspaceKind] | (string & {})
  /** The parsed package.json of the workspace, with the settings of devkit (`WorkspacePackageJson`). */
  readonly packageJson: WorkspacePackageJson
  /** The repo root, absolute, with forward slashes. */
  readonly root: string

  /**
   * Reads the workspace in a folder, resolved against the repo root (default: that of the cwd).
   *
   * @returns Undefined when its package.json has no name.
   */
  static read(dirpath: string, root: string = getRepoRootDirpath()): Workspace | undefined {
    const absoluteRoot = upath.resolve(root)
    const path = upath.relative(absoluteRoot, upath.resolve(absoluteRoot, dirpath))
    // Its devkit settings are checked where they are read (`devkitSettings`)
    const packageJson = fs.readJsonSync(
      upath.join(absoluteRoot, path, BuiltPackageFile.packageJson)
    ) as WorkspacePackageJson
    return packageJson.name ? new Workspace({ path, root: absoluteRoot, packageJson }) : undefined
  }

  /**
   * A workspace from a package.json at hand, with no file read.
   *
   * @param options.path - The workspace directory, absolute or from the repo root (not resolved against the cwd).
   * @throws {Error} If the package.json has no name.
   */
  constructor(options: { path: string; root: string; packageJson: WorkspacePackageJson }) {
    const { root, path, packageJson } = options
    this.root = upath.normalizeTrim(root)
    this.path = upath.isAbsolute(path) ? upath.relative(this.root, path) : upath.normalizeTrim(path)
    this.origin = upath.basename(upath.dirname(this.absolute(this.path)))
    this.packageJson = packageJson
    if (!packageJson.name) {
      throw new Error(`${this.packageJsonPath} has no name, so the folder is no workspace.`)
    }
    this.name = packageJson.name
  }

  /**
   * Lib or app (`WorkspaceKind`): directly in libs/ or apps/ of the repo root, else undefined. Not by `origin`, which
   * for a workspace in the root is the root's own folder name.
   */
  get kind(): WorkspaceKind | undefined {
    const folder = upath.dirname(this.path)
    return (Object.keys(WorkspaceKind) as WorkspaceKind[]).find((kind) => {
      return WorkspaceKind[kind] === folder
    })
  }

  /** Whether its package.json says it is private: then it is not published. */
  get isPrivate(): boolean {
    return this.packageJson.private === true
  }

  /** The folder that holds its source: 'libs/string/src'. */
  get srcDir(): string {
    return upath.join(this.path, WorkspaceFolder.src)
  }

  /** The examples folder beside src. Its files are run by hand. */
  get examplesDir(): string {
    return upath.join(this.path, WorkspaceFolder.examples)
  }

  /** Its package.json. */
  get packageJsonPath(): string {
    return upath.join(this.path, BuiltPackageFile.packageJson)
  }

  /** The dist folder in its own folder: where a build is made and checked before it moves to `distDir`. */
  get buildDir(): string {
    return upath.join(this.path, WorkspaceFolder.build)
  }

  /** The folder of its finished build: `.dist/<path>`. */
  get distDir(): string {
    return upath.join(RepoFolder.dist, this.path)
  }

  /** Its entry file: src/main.ts of an app, src/index.ts of any other (`WorkspaceEntryFile`). */
  get entryPoint(): string {
    return upath.join(this.srcDir, this.kind === 'app' ? WorkspaceEntryFile.app : WorkspaceEntryFile.lib)
  }

  /** A path from the repo root (one of the members), as an absolute path, for what touches the disk. */
  absolute(path: string): string {
    return upath.join(this.root, path)
  }

  /**
   * The `devkit` field of its package.json (`DevkitSettings`), checked. It never throws: an unknown key or a value of
   * the wrong form is left out, and is a problem that names the workspace and the key.
   */
  get devkitSettings(): { settings: DevkitSettings; problems: ConfigProblem[] } {
    const file = this.packageJsonPath
    const problems: ConfigProblem[] = []
    const problem = (key: string, text: string) => {
      return problems.push({ file, key, message: `${file} (${this.name}): ${text}` })
    }
    // The known keys of an object, each unknown one a problem. Undefined when it is not an object.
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
      return Object.fromEntries(
        Object.entries(value).filter(([name]) => {
          if (!known.includes(name)) {
            problem(
              `${key}.${name}`,
              `${key}.${name} is unknown to this version of devkit, which leaves it out. It knows: ${known.join(', ')}.`
            )
          }
          return known.includes(name)
        })
      )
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
      settings.build = checked
    }
    return { settings, problems }
  }

  /** The platform it declares in `devkit.platform`, or undefined, with the problems of that part (`devkitSettings`). */
  get platform(): { platform: LibPlatform | undefined; problems: ConfigProblem[] } {
    const { settings, problems } = this.devkitSettings
    return {
      platform: settings.platform,
      problems: problems.filter(({ key }) => {
        return key === DEVKIT || key === PLATFORM
      }),
    }
  }

  /** How an app is built (`devkit.build`), with defaults for what is not set, and the problems of that part. */
  get buildOptions(): { options: AppBuildOptions; problems: ConfigProblem[] } {
    const { settings, problems } = this.devkitSettings
    const build = settings.build ?? {}
    return {
      options: {
        bundleDependencies: build.bundleDependencies ?? false,
        external: build.external ?? [],
        optionalImport: build.optionalImport ?? [],
        copy: build.copy ?? [],
      },
      problems: problems.filter(({ key }) => {
        return key === DEVKIT || key.startsWith(BUILD)
      }),
    }
  }

  /** Reads all TypeScript files in `srcDir`, test files included, sorted; none in node_modules. */
  files(): string[] {
    return globSync(`${this.srcDir}/**/*.${braceOfExtnames(TS_EXTENSIONS)}`, {
      cwd: this.root,
      ignore: `**/${RepoFolder.nodeModules}/**`,
      posix: true,
    }).sort()
  }

  /** Reads its source files (`files` without a semantic extname prefix: no tests, examples, declarations). */
  sourceFiles(): string[] {
    return this.files().filter((filepath) => {
      return isSourceFile(filepath)
    })
  }
}
