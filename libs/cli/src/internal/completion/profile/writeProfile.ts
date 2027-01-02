import type { Profile } from './Profile'
import fs from 'node:fs'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

/** Writes a new text to a profile, in its encoding, unless the file is no longer as it was read. */
export function writeProfile(filepath: string, { bytes, encoding, mark }: Profile, text: string): void {
  const content = Buffer.concat([mark, Buffer.from(text, encoding)])
  if (bytes) {
    replaceContent(filepath, bytes, content)
    return
  }
  fs.mkdirSync(path.dirname(filepath), { recursive: true })
  createFile(filepath, content, { mode: 0o666, messageWhenThere: changedMeanwhile(filepath) })
}

// In place, not by a rename of a new file: that would make a link a file, and
// lose its owner, its rights on Windows and its other names. What it held is in
// a copy beside it until the new content is on the disk
function replaceContent(filepath: string, before: Buffer, content: Buffer): void {
  const handle = fs.openSync(filepath, 'r+')
  try {
    if (!fs.readFileSync(handle).equals(before)) {
      throw new Error(changedMeanwhile(filepath))
    }
    const copy = `${filepath}.before-completion`
    createFile(copy, before, {
      // for the user only: a profile may hold a token
      mode: 0o600,
      messageWhenThere:
        `${copy} is there: a change of the profile broke off, and this is what it held. Nothing is changed: ` +
        'put it back or delete it, then run it again.',
    })
    try {
      overwrite(handle, content)
    } catch (error) {
      restore(handle, before, `${filepath} is written in part. What it held is in ${copy}: put it back.`)
      fs.rmSync(copy)
      throw toError(error)
    }
    fs.rmSync(copy)
  } finally {
    fs.closeSync(handle)
  }
}

// whole, or not at all
function createFile(
  filepath: string,
  content: Buffer,
  { mode, messageWhenThere }: { mode: number; messageWhenThere: string }
): void {
  const handle = openNewFile(filepath, mode, messageWhenThere)
  try {
    overwrite(handle, content)
  } catch (error) {
    fs.closeSync(handle)
    fs.rmSync(filepath)
    throw toError(error)
  }
  fs.closeSync(handle)
}

function openNewFile(filepath: string, mode: number, messageWhenThere: string): number {
  try {
    return fs.openSync(filepath, 'wx', mode)
  } catch (error) {
    const isThere = error instanceof Error && 'code' in error && error.code === 'EEXIST'
    throw isThere ? new Error(messageWhenThere, { cause: error }) : toError(error)
  }
}

function restore(handle: number, before: Buffer, messageWhenNot: string): void {
  try {
    overwrite(handle, before)
  } catch (error) {
    throw new Error(messageWhenNot, { cause: error })
  }
}

// never empty on the way, as a file that is opened to be written anew is: on a
// full disk it keeps the place of what it held
function overwrite(handle: number, content: Buffer): void {
  for (let at = 0; at < content.length;) {
    at += fs.writeSync(handle, content, at, content.length - at, at)
  }
  fs.ftruncateSync(handle, content.length)
  fs.fsyncSync(handle)
}

function changedMeanwhile(filepath: string): string {
  return `${filepath} was changed meanwhile. Nothing is changed: run it again.`
}
