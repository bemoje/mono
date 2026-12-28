/**
 * The column names of the header line of a CSV text, as `tableToCsv` writes it: a delimiter inside quotes is part of the
 * name, and doubled quotes there are one quote. Whitespace around a name is left out, but not inside its quotes. A quote
 * that is never closed is a character as any other.
 * @example
 * parseCsvHeaderLine('id;"a;b"') // => ['id', 'a;b']
 */
export function parseCsvHeaderLine(headerLine: string, delimiter = ';'): string[] {
  const names: string[] = []
  let unclosed: string | undefined
  for (const part of headerLine.split(delimiter)) {
    const cell: string = unclosed === undefined ? part : unclosed + delimiter + part
    if (isQuoteOpen(cell)) {
      unclosed = cell
    } else {
      names.push(nameOf(cell))
      unclosed = undefined
    }
  }
  return unclosed === undefined ? names : [...names, ...unclosed.split(delimiter).map(nameOf)]
}

function isQuoteOpen(cell: string): boolean {
  const quoteCount = cell.split('"').length - 1
  return cell.trimStart().startsWith('"') && quoteCount % 2 === 1
}

function nameOf(cell: string): string {
  const text = cell.trim()
  const isQuoted = text.length > 1 && text.startsWith('"') && text.endsWith('"')
  return isQuoted ? text.slice(1, -1).replaceAll('""', '"') : text
}
