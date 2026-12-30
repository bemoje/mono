const FILE_EXTENSION =
  /^(?:[cm]?[jt]sx?|vue|json[c5]?|mdx?|txt|ya?ml|toml|xml|html|s?css|sh|ps1|bat|cmd|exe|[ct]sv|xlsx|docx|pdf|svg|png|lock)$/i

const SOURCE_DIRECTORY = /^(?:src|apps|libs|packages|tests|examples)$/

// The root of a disk, a home directory, a variable, a package or a site
const STARTS_OUTSIDE =
  /^(?:[/\\~%$]|[a-z]:[\\/]|@[\w-]+\/|(?:node|npm|workspace):|node_modules[\\/]|[\w.-]+\.(?:com|org|net|io)\/)/i

const PART_OF_PATH = /[/\\.~%$:]/

// A pattern or a step up
const NO_NAME = /^[*?.[\]{}!]*$/

/**
 * Whether a word is a path in a project, a directory or a file by its name alone;
 * or a path outside it, which no move in the project makes false.
 */
export function pathKindOf(
  word: string,
  /** What the project says of its own names, which goes before what a word looks like. */
  isOwnPath: (word: string) => boolean
): 'project' | 'outside' | undefined {
  if (!PART_OF_PATH.test(word)) {
    return undefined
  }
  if (isOwnPath(word)) {
    return 'project'
  }
  if (STARTS_OUTSIDE.test(word)) {
    return 'outside'
  }
  return isInProject(word) ? 'project' : undefined
}

function isInProject(word: string): boolean {
  const segments = word.split(/[/\\]/)
  const names = segments.filter((segment) => {
    return !NO_NAME.test(segment)
  })
  const last = names.at(-1)
  if (last === undefined || segments.length === 1) {
    return isFileName(word)
  }
  const startsWithDot = /^\.{1,2}[/\\]|^\.\w/.test(word)
  const isDirectory = /[/\\]$/.test(word)
  const hasSourceDirectory = names.some((name) => {
    return SOURCE_DIRECTORY.test(name)
  })
  return startsWithDot || isDirectory || hasSourceDirectory || isFileName(last)
}

function isFileName(word: string): boolean {
  const [stem = '', ...extensions] = word.split('.')
  return !NO_NAME.test(stem) && extensions.length > 0 && FILE_EXTENSION.test(extensions.at(-1)!)
}
