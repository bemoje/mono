import { globSync } from 'glob'

/** Every file of a build directory, as paths in it, sorted. */
export function listBuiltFiles(buildDirpath: string): string[] {
  return globSync('**', { cwd: buildDirpath, nodir: true, dot: true, posix: true }).sort()
}
