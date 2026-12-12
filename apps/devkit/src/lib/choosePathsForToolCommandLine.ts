import { fitFilesByFolders } from './fitFilesByFolders'

/**
 * How many characters the paths given to a tool may take. Node runs the tool's bin, with no shell between: a command
 * line on Windows holds 32,767 characters, which leaves room for node, the bin and the other arguments.
 */
const MAX_PATHS_CHARS = 30_000

/**
 * The paths that a tool is given for the files of a task, and how the log line says them. A list longer than 30,000
 * characters has folders in place of files (`fitFilesByFolders`), and when not even those fit, the tool is given what
 * works on every file, as it is when everything is to be run.
 *
 * @param pathsForEveryFile - What makes the tool work on every file: no path (ESLint, vitest), or `.` (Prettier).
 * @returns Undefined for an empty list: nothing to run. Otherwise the paths, and what to put after the command as it is
 * typed: ` <12 files>`, ` <1500 files, as 40 paths of which 20 folders>`, the paths for every file, and why when the
 * files did not fit.
 */
export function choosePathsForToolCommandLine(
  files: readonly string[],
  isEverything: boolean,
  pathsForEveryFile: readonly string[] = []
): { paths: string[]; said: string } | undefined {
  const forEveryFile = (why = '') => {
    return {
      paths: [...pathsForEveryFile],
      said: [...pathsForEveryFile, why]
        .map((word) => {
          return ` ${word}`
        })
        .join('')
        .trimEnd(),
    }
  }
  if (isEverything) {
    return forEveryFile()
  }
  if (files.length === 0) {
    return undefined
  }
  const fitted = fitFilesByFolders(files, MAX_PATHS_CHARS)
  if (!fitted) {
    return forEveryFile(`(${files.length} files do not fit on a command line, even as folders: all of them)`)
  }
  const count = `${files.length} file${files.length === 1 ? '' : 's'}`
  const folders = fitted.filter((path) => {
    return path.endsWith('/')
  }).length
  return {
    paths: fitted,
    said: folders ? ` <${count}, as ${fitted.length} paths of which ${folders} folders>` : ` <${count}>`,
  }
}
