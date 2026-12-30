/**
 * Whether a word is a path of the project by its first name: a path in one of its folders, or a subpath of one of its
 * packages, which names a file. Alone, a folder counts only when its name starts with a dot: any other may be a word.
 */
export function createIsOwnPath({
  folders = [],
  scope,
}: {
  /** The folders at the root of the project, by name. */
  folders?: readonly string[]
  /** The npm scope of its packages, as `@acme`. */
  scope?: string
}): (word: string) => boolean {
  return (word) => {
    const [first = '', ...rest] = word.split(/[/\\]/)
    return first === scope
      ? rest.slice(1).some(Boolean)
      : folders.includes(first) && (rest.length > 0 || first.startsWith('.'))
  }
}
