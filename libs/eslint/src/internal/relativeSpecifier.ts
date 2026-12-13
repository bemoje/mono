import path from 'node:path'

/** The specifier of a file from another, as the repo writes it: posix, no extension, `./` in front of a sibling. */
export function relativeSpecifier(from: string, to: string): string {
  const relative = path
    .relative(path.dirname(from), to)
    .replaceAll('\\', '/')
    .replace(/\.[cm]?[jt]sx?$/, '')
  return relative.startsWith('.') ? relative : `./${relative}`
}
