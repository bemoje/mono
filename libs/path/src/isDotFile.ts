/**
 * Whether the last segment of a path is a dotfile: a single dot with more after it, not `..` or a second dot.
 */
export function isDotFile(filepath: string): boolean {
  return /(?:^|[/\\])(\.(?!\.)[^/\\]+)$/.test(filepath)
}
