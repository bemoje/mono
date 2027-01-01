import type { Profile } from './Profile'
import fs from 'node:fs'
import path from 'node:path'

/** Writes a new text to a profile, in its encoding, unless the file is no longer as it was read. */
export function writeProfile(filepath: string, { bytes, encoding, mark }: Profile, text: string): void {
  const current = fs.existsSync(filepath) ? fs.readFileSync(filepath) : undefined
  const isAsRead = bytes && current ? bytes.equals(current) : bytes === current
  if (!isAsRead) {
    throw new Error(`${filepath} was changed meanwhile. Nothing is changed: run it again.`)
  }
  fs.mkdirSync(path.dirname(filepath), { recursive: true })
  // in place: a link stays one, and the file keeps its permissions
  fs.writeFileSync(filepath, Buffer.concat([mark, Buffer.from(text, encoding)]))
}
