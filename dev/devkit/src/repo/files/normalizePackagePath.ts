import upath from 'upath'

/**
 * A path as a package.json writes it, in the form git gives paths: without `./` and without a slash at its end. What
 * reads such a path (the build, the changeset status, the dead-files check) reads it by this.
 */
export function normalizePackagePath(path: string): string {
  return upath.normalize(path).replace(/\/$/, '')
}
