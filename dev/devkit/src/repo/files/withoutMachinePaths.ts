import os from 'node:os'

const SEPARATOR = String.raw`[\\/]+`
// A directory's name may hold spaces: the separator after it says where
// it ends.
// A name with none after it ends at a space
const DIRECTORY = String.raw`(?! )[^\\/\n\r"'<>|:*?]+(?<! )`
const NAME_CHARACTER = String.raw`[^\\/\s"'<>|:*?(),;]`
const DRIVE = String.raw`(?<![A-Za-z])[A-Za-z]:`
// Where a path with no drive starts: not inside a URL or a relative path, nor
// after what a glob of the tags begins with
const START = String.raw`(?<![^\s"'\x60(\[{=,;<>|])(?<!<(?:lib|workspace)>)`
// Where the name of a directory ends
const END = String.raw`(?![^\\/\s"'\x60:;,()<>|\]}])`

const FILE_SCHEME = /file:(?:\/+(?=[a-z]:)|(?=\/\/))/gi

// A user's directory, of this machine or another, also as a Unix shell
// or a share
// spells it
const PROFILE = new RegExp(
  String.raw`(?:${DRIVE}|${START}(?=[\\/]))(?:${SEPARATOR}[^\\/\s]+){0,2}?${SEPARATOR}(?:Users|home)${SEPARATOR}(?:${DIRECTORY}(?=[\\/])|${NAME_CHARACTER}+)`,
  'gi'
)

// A drive path, a UNC path, and a POSIX path of two names or more
const ABSOLUTE = new RegExp(
  [
    `${DRIVE}${SEPARATOR}(?:${DIRECTORY}${SEPARATOR})*${NAME_CHARACTER}*`,
    String.raw`${START}[\\/]{2,}(?:${DIRECTORY}${SEPARATOR})+${NAME_CHARACTER}*`,
    `(?:${START}|(?<=:))/(?:${DIRECTORY}/)+${NAME_CHARACTER}*`,
  ].join('|'),
  'g'
)

/**
 * A text that names no directory of the machine, for what is said of a failure: a path inside the checkout is one from its
 * root, a user's directory is `~`, and of any other absolute path only the last name is left.
 */
export function withoutMachinePaths(
  text: string,
  /** The root of the checkout. */
  root: string,
  home: string = os.homedir()
): string {
  const rootDirectory = patternOfDirectory(root)
  return text
    .replaceAll(FILE_SCHEME, '')
    .replaceAll(new RegExp(`${rootDirectory}${SEPARATOR}`, 'gi'), '')
    .replaceAll(new RegExp(`${rootDirectory}${END}`, 'gi'), '.')
    .replaceAll(new RegExp(`${patternOfDirectory(home)}${END}`, 'gi'), '~')
    .replaceAll(PROFILE, '~')
    .replaceAll(ABSOLUTE, toLastName)
}

// The directory however its separators are written, and not as the end
// of another
// name
function patternOfDirectory(directory: string): string {
  const names = directory
    .replace(/[\\/]+$/, '')
    .split(/[\\/]+/)
    .map((name) => {
      return RegExp.escape(name)
    })
  return String.raw`(?<![\w.-])${names.join(SEPARATOR)}`
}

function toLastName(path: string): string {
  return `.../${path.split(/[\\/]+/).findLast(Boolean)}`
}
