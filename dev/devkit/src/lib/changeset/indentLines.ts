/** The lines, each indented by two spaces, joined by a line break. */
export function indentLines(lines: readonly string[]): string {
  return lines
    .map((line) => {
      return `  ${line}`
    })
    .join('\n')
}
