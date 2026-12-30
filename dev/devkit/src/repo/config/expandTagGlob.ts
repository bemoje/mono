import { braceOfDirectories } from './braceOfDirectories'

/**
 * A glob of a tag with each placeholder (`<lib>`) made one glob of its directories, in braces.
 *
 * @returns Undefined when a placeholder is not known or has no directory.
 */
export function expandTagGlob(
  glob: string,
  placeholders: Readonly<Record<string, readonly string[]>>,
  /** Called with each placeholder, as written, that is not known. */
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
    return braceOfDirectories(placeholders[name])
  })
  return isEmpty ? undefined : expanded
}
