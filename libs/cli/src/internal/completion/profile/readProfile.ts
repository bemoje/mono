import type { Profile } from './Profile'
import fs from 'node:fs'

// Windows PowerShell writes its files with the first of these marks
const MARKS = [
  { mark: Buffer.from([0xff, 0xfe]), encoding: 'utf16le' },
  { mark: Buffer.from([0xef, 0xbb, 0xbf]), encoding: 'utf8' },
] as const

/**
 * Reads the profile of a shell. It is empty when there is no file, and undefined when the file is neither UTF-8 nor
 * UTF-16 LE.
 */
export function readProfile(filepath: string): Profile | undefined {
  // a link to a missing file throws here, as no new file may take its place
  const isThere = fs.lstatSync(filepath, { throwIfNoEntry: false }) !== undefined
  const bytes = isThere ? fs.readFileSync(filepath) : undefined
  const { mark, encoding } = MARKS.find((known) => {
    return bytes?.subarray(0, known.mark.length).equals(known.mark)
  }) ?? { mark: Buffer.alloc(0), encoding: 'utf8' as const }
  const body = bytes?.subarray(mark.length) ?? Buffer.alloc(0)
  const text = body.toString(encoding)
  // a file that would not be written back byte for byte is not changed
  const isText = Buffer.from(text, encoding).equals(body) && !text.includes('\0')
  return isText ? { bytes, encoding, mark, text } : undefined
}
