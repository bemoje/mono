import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { toError } from '@bemoje/fn/toError'
import fs from 'fs-extra'

// What was found of each root
const found = new Map<string, boolean>()

/**
 * Whether the file system of a root finds a path whatever its case (Windows and macOS by default): it is asked once
 * per root, by looking the root up in the other case. A root that is not there, or has no letter, counts as
 * case-sensitive.
 */
export function isCaseInsensitive(root: string): boolean {
  if (!found.has(root)) {
    found.set(root, ask(root))
  }
  return found.get(root)!
}

function ask(root: string): boolean {
  const toggled = [...root].map((char) => {
    return char === char.toLowerCase() ? char.toUpperCase() : char.toLowerCase()
  })
  const other = toggled.join('')
  if (other === root) {
    return false
  }
  try {
    return fs.statSync(other).ino === fs.statSync(root).ino
  } catch (error) {
    const failure = toError(error)
    if (!isDeadPathError(failure) && !isUnreadableError(failure)) {
      throw failure
    }
    return false
  }
}
