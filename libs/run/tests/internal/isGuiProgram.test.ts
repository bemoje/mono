import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { isGuiProgram } from '../../src/internal/isGuiProgram'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const GUI = 2
const CONSOLE = 3
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'is-gui-program-'))
let count = 0
const write = (content: Buffer | string) => {
  const file = path.join(base, `program-${count++}.exe`)
  fs.writeFileSync(file, content)
  return file
}
/** The bytes of a program up to its subsystem, with the PE header at `headerAt`. */
const programOf = (subsystem: number, headerAt = 128) => {
  const bytes = Buffer.alloc(headerAt + 94)
  bytes.write('MZ', 0, 'latin1')
  bytes.writeUInt32LE(headerAt, 0x3c)
  bytes.write('PE\0\0', headerAt, 'latin1')
  bytes.writeUInt16LE(subsystem, headerAt + 92)
  return bytes
}

describe(isGuiProgram.name, () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should tell a GUI program from a console one, wherever the header starts', () => {
    expect(isGuiProgram(write(programOf(GUI)))).toBe(true)
    expect(isGuiProgram(write(programOf(GUI, 64)))).toBe(true)
    expect(isGuiProgram(write(programOf(GUI, 9000)))).toBe(true)
    expect(isGuiProgram(write(programOf(CONSOLE)))).toBe(false)
  })

  it('should be false for what is no program, or ends before its subsystem', () => {
    const noSignature = programOf(GUI)
    noSignature.write('NE', 128, 'latin1')
    const headerPastTheEnd = programOf(GUI)
    headerPastTheEnd.writeUInt32LE(0xff_ff_ff_ff, 0x3c)
    for (const content of [
      '',
      'MZ',
      '@echo off\r\n',
      noSignature,
      headerPastTheEnd,
      programOf(GUI).subarray(0, 128 + 92),
    ]) {
      expect(isGuiProgram(write(content))).toBe(false)
    }
  })

  it('should be false for what cannot be read', () => {
    expect(isGuiProgram(path.join(base, 'missing.exe'))).toBe(false)
    expect(isGuiProgram(base)).toBe(false)
  })

  it('should read the program of an app alias, which cannot be opened itself', () => {
    const openSync = fs.openSync
    vi.spyOn(fs, 'openSync').mockImplementation((file, ...rest) => {
      if (file === 'alias.exe') {
        throw Object.assign(new Error('EACCES'), { code: 'EACCES', syscall: 'open' })
      }
      return openSync(file, ...rest)
    })
    const readlinkSync = vi.spyOn(fs, 'readlinkSync')
    readlinkSync.mockReturnValueOnce(write(programOf(GUI)))
    expect(isGuiProgram('alias.exe')).toBe(true)
    readlinkSync.mockReturnValueOnce(write(programOf(CONSOLE)))
    expect(isGuiProgram('alias.exe')).toBe(false)
  })

  it('should close what it opened', () => {
    const programs = [write(programOf(GUI)), write('no program')]
    const closeSync = vi.spyOn(fs, 'closeSync')
    programs.forEach(isGuiProgram)
    expect(closeSync).toHaveBeenCalledTimes(2)
  })

  it('should throw what is no failure of a call of the system', () => {
    vi.spyOn(fs, 'openSync').mockImplementation(() => {
      throw new TypeError('broken')
    })
    expect(() => {
      isGuiProgram('program.exe')
    }).toThrow('broken')
    vi.restoreAllMocks()
    vi.spyOn(fs, 'readSync').mockImplementation(() => {
      throw new TypeError('broken too')
    })
    expect(() => {
      isGuiProgram(write(programOf(GUI)))
    }).toThrow('broken too')
  })
})
