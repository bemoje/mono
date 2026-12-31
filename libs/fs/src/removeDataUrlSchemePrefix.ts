/**
 * Removes the data URL scheme prefix from a given string.
 */
export function removeDataUrlSchemePrefix(dataUrl: string): string {
  return dataUrl.replace(/^data:.+;base64,/, '')
}
