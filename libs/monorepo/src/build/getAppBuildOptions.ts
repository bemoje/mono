import type { Workspace } from '../workspace/Workspace'

/** How an app is built: the `devkit.build` field of its package.json, with the defaults for what it does not set. */
export interface AppBuildOptions {
  /** The app's dependencies go into the bundle too, all but `external`. Default: false, every dependency stays out. */
  bundleDependencies: boolean
  /** Dependencies that stay outside the bundle, and that the published package lists. */
  external: string[]
  /** Packages that the bundle imports only where they happen to be installed: not bundled, and not listed. */
  optionalImport: string[]
  /** Files of the app's folder that are published as they are. */
  copy: string[]
}

// 'platform' is read by getLibPlatform
const DEVKIT_KEYS = ['build', 'platform']
const BUILD_KEYS = ['bundleDependencies', 'external', 'optionalImport', 'copy'] as const

/**
 * Reads how an app is built from the `devkit` field of its package.json:
 * `"devkit": { "build": { "bundleDependencies": true, "external": [...], "optionalImport": [...], "copy": [...] } }`,
 * each key only where it is set. A workspace without the field gets the defaults. The field is not published:
 * `getPackageJsonPublishedFields` leaves it out. Its `platform` key is the platform a lib declares, which
 * `getLibPlatform` reads.
 *
 * @throws {Error} If the field has a key that devkit does not know, or a value of the wrong type: the message names the
 * workspace and the key.
 */
export function getAppBuildOptions(workspace: Workspace): AppBuildOptions {
  const fail = (message: string) => {
    throw new Error(`${workspace.relativePath}/package.json (${workspace.name}): ${message}`)
  }
  const objectAt = (value: unknown, key: string, known: readonly string[]): Record<string, unknown> => {
    if (value === undefined) {
      return {}
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return fail(`${key} has to be an object.`)
    }
    for (const name of Object.keys(value)) {
      if (!known.includes(name)) {
        fail(`${key}.${name} is not a setting of devkit. It knows: ${known.join(', ')}.`)
      }
    }
    return value as Record<string, unknown>
  }
  const devkit = objectAt(workspace.packageJson.devkit, 'devkit', DEVKIT_KEYS)
  const build = objectAt(devkit.build, 'devkit.build', BUILD_KEYS)

  const list = (key: (typeof BUILD_KEYS)[number]): string[] => {
    const value = build[key] ?? []
    return !Array.isArray(value) || value.some((item) => typeof item !== 'string')
      ? fail(`devkit.build.${key} has to be a list of strings.`)
      : (value as string[])
  }
  const bundleDependencies = build.bundleDependencies ?? false
  if (typeof bundleDependencies !== 'boolean') {
    fail('devkit.build.bundleDependencies has to be true or false.')
  }
  return {
    bundleDependencies: bundleDependencies as boolean,
    external: list('external'),
    optionalImport: list('optionalImport'),
    copy: list('copy'),
  }
}
