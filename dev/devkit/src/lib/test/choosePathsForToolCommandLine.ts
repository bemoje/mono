import { fitFilesByDirectories } from './fitFilesByDirectories'

// How many characters the paths given to a tool may take. Node runs the tool's
// bin, with no shell between: a command line on Windows holds 32,767
// characters, which leaves room for node, the bin and the other arguments.
const MAX_PATHS_CHARS = 30_000

/**
 * The paths that a tool is given for the files of a task, and how the log line says them. A list longer than 30,000
 * characters has directories in place of files, and when not even those fit, the tool is given no path, which makes it work
 * on every file, as it is when everything is to be run.
 *
 * @returns Undefined for an empty list: nothing to run. Otherwise the paths, and what to put after the command as it is
 * typed: ` <12 files>`, ` <1500 files, as 40 paths of which 20 directories>`, no path for every file, and why when the
 * files did not fit.
 */
export function choosePathsForToolCommandLine(
  files: readonly string[],
  { isEverything }: { isEverything: boolean }
): { paths: string[]; said: string } | undefined {
  if (isEverything) {
    return { paths: [], said: '' }
  }
  if (files.length === 0) {
    return undefined
  }
  const fitted = fitFilesByDirectories(files, MAX_PATHS_CHARS)
  if (!fitted) {
    return {
      paths: [],
      said: ` (${files.length} files do not fit on a command line, even as directories: all of them)`,
    }
  }
  const count = `${files.length} file${files.length === 1 ? '' : 's'}`
  const directories = fitted.filter((path) => {
    return path.endsWith('/')
  }).length
  return {
    paths: fitted,
    said: directories
      ? ` <${count}, as ${fitted.length} paths of which ${directories} directories>`
      : ` <${count}>`,
  }
}
