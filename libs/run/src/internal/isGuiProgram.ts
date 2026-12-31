import { isSystemError } from './isSystemError'
import { toError } from '@bemoje/fn/toError'
import fs from 'node:fs'

// In the header of a Windows program, which starts where the DOS header in
// front of it says
const PE_HEADER = { startIsAt: 0x3c, signature: 'PE\0\0', subsystemIsAt: 92, length: 94 } as const
const SUBSYSTEM_GUI = 2

/**
 * Whether a file is a Windows program with a window and no console (subsystem GUI), by its header. An app alias of
 * the Store (in the directory `'WindowsApps'`) cannot be opened, but is a link to its program. False for what cannot be
 * read.
 */
export function isGuiProgram(file: string): boolean {
  let fd: number | undefined
  try {
    fd = openProgram(file)
    const dosHeader = readBytes(fd, 0, PE_HEADER.startIsAt + 4)
    if (!dosHeader.toString('latin1').startsWith('MZ')) {
      return false
    }
    const header = readBytes(fd, dosHeader.readUInt32LE(PE_HEADER.startIsAt), PE_HEADER.length)
    return (
      header.toString('latin1').startsWith(PE_HEADER.signature) &&
      header.readUInt16LE(PE_HEADER.subsystemIsAt) === SUBSYSTEM_GUI
    )
  } catch (error) {
    if (!isSystemError(error)) {
      throw toError(error)
    }
    return false
  } finally {
    if (fd !== undefined) {
      fs.closeSync(fd)
    }
  }
}

function openProgram(file: string): number {
  try {
    return fs.openSync(file, 'r')
  } catch (error) {
    if (!isSystemError(error)) {
      throw toError(error)
    }
    return fs.openSync(fs.readlinkSync(file), 'r')
  }
}

// Zeros past the end of the file
function readBytes(fd: number, start: number, length: number): Buffer {
  const bytes = Buffer.alloc(length)
  fs.readSync(fd, bytes, 0, length, start)
  return bytes
}
