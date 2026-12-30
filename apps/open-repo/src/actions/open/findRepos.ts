import { escape } from 'glob'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'
import { isWindows } from '@bemoje/os/isWindows'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'
import upath from 'upath'

// `~` as the whole of the first part of a path, not as in `~name`
const HOME_MARK = /^~(?=$|[/\\])/

/** The directories that the globs match, sorted by name. */
export function findRepos(repoGlobs: readonly string[]): string[] {
  return resolveDirpathGlobs(repoGlobs.map(expandHomeMark)).sort((a, b) => {
    return upath.basename(a).localeCompare(upath.basename(b))
  })
}

function expandHomeMark(glob: string): string {
  return glob.replace(HOME_MARK, () => {
    // The home directory is a path, so none of its characters are glob syntax
    return escape(getHomeDirectory(), { windowsPathsNoEscape: !!isWindows(), magicalBraces: true })
  })
}
