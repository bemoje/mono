/** A value as the text of a JSON file: indented by two spaces, with a final line break. */
export function renderJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}
