import type { AppBuildOptions } from './types/AppBuildOptions'
import type { ConfigProblem } from './types/ConfigProblem'
import type { Workspace } from './types/Workspace'
import { getDevkitSettings } from './getDevkitSettings'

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
