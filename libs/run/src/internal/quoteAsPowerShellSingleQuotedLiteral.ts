/**
 * A value as a PowerShell single-quoted string, which expands nothing: each character that PowerShell takes for a
 * single quote (`'` and U+2018 to U+201B) is doubled.
 */
export default function quoteAsPowerShellSingleQuotedLiteral(value: string): string {
  return `'${value.replaceAll(/['‘-‛]/g, '$&$&')}'`
}
