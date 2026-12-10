import path from 'node:path'
import upath from 'upath'

/**
 * The directories of the PATH environment variable, as globs for `resolveDirpathGlobs`, like those of `rootdirs`: with
 * forward slashes, and glob syntax in a name written as a class, so that `Program Files (x86)` is that directory. One
 * that is not absolute is left out: which directory it is depends on where the index is built.
 */
export function rootdirsOfPATH(PATH: string = process.env.PATH ?? ''): string[] {
  return PATH.split(path.delimiter)
    .map((dirpath) => dirpath.trim().replace(/^"(.*)"$/, '$1'))
    .filter((dirpath) => upath.isAbsolute(dirpath))
    .map((dirpath) => upath.normalize(dirpath).replaceAll(/[?*()[\]{}]/g, '[$&]'))
}
