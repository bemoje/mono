/** Tests a path by an expression, which is of its name or of all of it. The path has forward slashes. */
export function matcherOfExpression(
  expression: RegExp,
  { isName }: { isName?: boolean } = {}
): (fspath: string) => boolean {
  return (fspath) => {
    // a root ends in a slash, and has no name
    if (isName) {
      return expression.test(fspath.slice(fspath.lastIndexOf('/') + 1))
    }
    return expression.test(fspath.endsWith('/') ? fspath.slice(0, -1) : fspath)
  }
}
