import type { RepoText } from './RepoText'

const UTF16_MARKS = [
  { encoding: 'utf-16le', mark: Buffer.from([0xff, 0xfe]) },
  { encoding: 'utf-16be', mark: Buffer.from([0xfe, 0xff]) },
] as const

/**
 * The text of the bytes of a file, in whatever encoding: UTF-16 by its byte order mark, nothing for a binary file,
 * which is one with a NUL byte, and else UTF-8, where a byte that is not of it leaves the ASCII around it as it is.
 */
export function decodeRepoText(bytes: Buffer): Omit<RepoText, 'file'> {
  const utf16 = UTF16_MARKS.find(({ mark }) => {
    return bytes.subarray(0, mark.length).equals(mark)
  })
  if (utf16) {
    return { text: new TextDecoder(utf16.encoding).decode(bytes) }
  }
  if (bytes.includes(0)) {
    return {}
  }
  const text = bytes.toString('utf8')
  return { text, isUtf8: Buffer.from(text, 'utf8').equals(bytes) }
}
