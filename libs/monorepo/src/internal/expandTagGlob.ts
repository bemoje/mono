import { braceOfFolders } from './braceOfFolders'

/**
 * A glob of a tag with each placeholder (`<lib>`) made one glob of its folders: `{libs/a,libs/b}/src/**`.
 *
 * @param onUnknown - Called with each placeholder, as written, that is not known.
 * @returns Undefined when a placeholder is not known or has no folder.
 */
export function expandTagGlob(
  glob: string,
  placeholders: Readonly<Record<string, readonly string[]>>,
  onUnknown: (written: string) => void = () => {}
): string | undefined {
  let isEmpty = false
  const expanded = glob.replaceAll(/<([^<>]*)>/g, (written, name: string) => {
    if (!Object.hasOwn(placeholders, name)) {
      onUnknown(written)
      isEmpty = true
      return written
    }
    isEmpty ||= placeholders[name].length === 0
    return braceOfFolders(placeholders[name])
  })
  return isEmpty ? undefined : expanded
}
