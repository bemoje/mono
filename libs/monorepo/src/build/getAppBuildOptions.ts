import type { ConfigProblem } from '../workspace/ConfigProblem'
import type { Workspace } from '../workspace/Workspace'
import { getDevkitSettings } from '../workspace/getDevkitSettings'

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

/**
 * Reads how an app is built from the `devkit` field of its package.json:
 * `"devkit": { "build": { "bundleDependencies": true, "external": [...], "optionalImport": [...], "copy": [...] } }`,
 * each key only where it is set, and the default for the rest. It never throws: a key that this version of devkit does
 * not know, and a value of the wrong form, are left out, and the problems are those of the field and of its `build`
 * (`getDevkitSettings`), each naming the workspace and the key. The field is not published:
 * `getPackageJsonPublishedFields` leaves it out. Its `platform` key is the platform a lib declares, which
 * `getLibPlatform` reads.
 */
export function getAppBuildOptions(workspace: Workspace): { options: AppBuildOptions; problems: ConfigProblem[] } {
  const { settings, problems } = getDevkitSettings(workspace)
  const build = settings.build ?? {}
  return {
    options: {
      bundleDependencies: build.bundleDependencies ?? false,
      external: build.external ?? [],
      optionalImport: build.optionalImport ?? [],
      copy: build.copy ?? [],
    },
    problems: problems.filter(({ key }) => key === 'devkit' || key.startsWith('devkit.build')),
  }
}
