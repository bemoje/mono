const PATCH = 'patch:'
const NAME_OF_RESOLUTION_KEY = /^(@[^/@]+\/[^/@]+|[^/@]+)(?:@.*)?$/

/**
 * The packages that a `patch:` entry of the `resolutions` of a package.json pins, by name, each with its patch file
 * (`.yarn/patches/x.patch`). An entry for a package nested under another (`a/b`) is left out.
 */
export function getPatchedPackages(
  resolutions: Readonly<Record<string, string>> = {}
): Readonly<Record<string, string>> {
  const patched: Record<string, string> = {}
  for (const [key, value] of Object.entries(resolutions)) {
    const name = key.match(NAME_OF_RESOLUTION_KEY)?.[1]
    if (name && value.startsWith(PATCH)) {
      patched[name] = value.slice(value.lastIndexOf('#') + 1).replace(/^~\//, '')
    }
  }
  return patched
}
