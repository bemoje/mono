import type { IndexBuild } from './IndexBuild'
import upath from 'upath'

/** Counts the extension of a file that the build found, when the build counts them. */
export function countFileExtension(build: IndexBuild, fspath: string): void {
  if (!build.fileExtensions) {
    return
  }
  const ext = upath.extname(fspath).toLowerCase()
  build.fileExtensions[ext] = (build.fileExtensions[ext] ?? 0) + 1
}
