/**
 * Whether a word is a path of the project by its first name: a path in one of its directories, or one of its packages or a
 * subpath of one. Alone, a directory counts only when its name starts with a dot: any other may be a word.
 */
export function createIsOwnPath({
  directories = [],
  scope,
}: {
  /** The directories at the root of the project, by name. */
  directories?: readonly string[]
  /** The npm scope of its packages, as `@acme`. */
  scope?: string
}): (word: string) => boolean {
  return (word) => {
    const [first = '', ...rest] = word.split(/[/\\]/)
    return first === scope
      ? rest.some(Boolean)
      : directories.includes(first) && (rest.length > 0 || first.startsWith('.'))
  }
}
