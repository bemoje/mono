/** Lines as the text of a file, with a final line break. */
export function renderLines(lines: readonly string[]): string {
  return `${lines.join('\n')}\n`
}
