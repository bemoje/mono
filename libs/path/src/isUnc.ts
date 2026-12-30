/**
 * Determines if a given filepath is a UNC path: two or more separators, a server and a share.
 */
export function isUnc(filepath: string): boolean {
  return /^[/\\]{2,}[^/\\]+[/\\]+[^/\\]+/.test(filepath)
}
