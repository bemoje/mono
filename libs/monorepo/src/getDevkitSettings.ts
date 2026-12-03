import type { AppBuildOptions } from './types/AppBuildOptions'
import type { ConfigProblem } from './types/ConfigProblem'
import type { DevkitSettings } from './types/DevkitSettings'
import type { LibPlatform } from './types/LibPlatform'
import type { Workspace } from './types/Workspace'
import { getWorkspacePackageJsonPath } from './getWorkspacePackageJsonPath'

// The keys and the platforms that the check accepts are those of the types: one that the type has and the list not, or
// the other way round, does not compile
const DEVKIT_KEYS = Object.keys({ build: true, platform: true } satisfies Record<keyof DevkitSettings, true>)
const BUILD_KEYS = Object.keys({
  bundleDependencies: true,
  external: true,
  optionalImport: true,
  copy: true,
} satisfies Record<keyof AppBuildOptions, true>) as (keyof AppBuildOptions)[]
const PLATFORMS = Object.keys({ node: true, neutral: true } satisfies Record<LibPlatform, true>) as LibPlatform[]

/**
 * Reads the settings of devkit from the `devkit` field of a workspace's package.json (`DevkitSettings`), and checks
 * them, as read from disk: `"devkit": { "platform": "neutral", "build": { "copy": [...] } }`. It never throws. A key
 * that this version of devkit does not know, and a value of the wrong form, are left out, as if they were not there,
 * and each is a problem that names the workspace and the key (`ConfigProblem`). `getLibPlatform` and
 * `getAppBuildOptions` read their part of it.
 */
export function getDevkitSettings(workspace: Workspace): { settings: DevkitSettings; problems: ConfigProblem[] } {
  const file = getWorkspacePackageJsonPath(workspace, 'root')
  const problems: ConfigProblem[] = []
  const problem = (key: string, text: string) =>
    problems.push({ file, key, message: `${file} (${workspace.name}): ${text}` })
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
  const devkit = objectAt(workspace.packageJson.devkit, 'devkit', DEVKIT_KEYS) ?? {}
  const platform = devkit.platform
  if (PLATFORMS.includes(platform as LibPlatform)) {
    settings.platform = platform as LibPlatform
  } else if (platform !== undefined) {
    problem(
      'devkit.platform',
      `devkit.platform is ${JSON.stringify(platform)}, which is not a platform. It knows: ${PLATFORMS.join(', ')}.`
    )
  }

  const build = objectAt(devkit.build, 'devkit.build', BUILD_KEYS)
  if (build && devkit.build !== undefined) {
    const checked: Partial<AppBuildOptions> = {}
    for (const key of BUILD_KEYS.filter((name) => build[name] !== undefined)) {
      const value = build[key]
      if (key === 'bundleDependencies') {
        if (typeof value === 'boolean') {
          checked.bundleDependencies = value
        } else {
          problem(`devkit.build.${key}`, `devkit.build.${key} has to be true or false.`)
        }
      } else if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
        checked[key] = value
      } else {
        problem(`devkit.build.${key}`, `devkit.build.${key} has to be a list of strings.`)
      }
    }
    settings.build = checked
  }
  return { settings, problems }
}
