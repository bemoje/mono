/** The text without `left` and `right` around it, or as it is when it does not have both. */
export function unwrapText(text: string, left: string, right: string = left): string {
  const isWrapped = text.length >= left.length + right.length && text.startsWith(left) && text.endsWith(right)
  return isWrapped ? text.slice(left.length, text.length - right.length) : text
}
