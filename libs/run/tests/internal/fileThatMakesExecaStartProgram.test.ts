import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fileThatMakesExecaStartProgram } from '../../src/internal/fileThatMakesExecaStartProgram'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { platform } from '../../src/internal/platform'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const cwd = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'file-for-execa-')))
fs.writeFileSync(path.join(cwd, process.platform === 'win32' ? 'own.cmd' : 'own'), '', { mode: 0o755 })
const program = path.join('elsewhere', 'own')

describe(fileThatMakesExecaStartProgram.name, () => {
  afterEach(() => {
    return vi.restoreAllMocks()
  })
  afterAll(() => {
    return removeWhenFree(cwd)
  })

  it('should give execa the name, or the full path where a program of that name is in cwd, on every system', () => {
    for (const isWindows of [true, false]) {
      vi.spyOn(platform, 'isWindows').mockReturnValue(isWindows)
      expect(fileThatMakesExecaStartProgram({ file: 'own', options: { cwd } }, program)).toBe(program)
      expect(fileThatMakesExecaStartProgram({ file: 'own', options: { cwd: pathToFileURL(cwd) } }, program)).toBe(
        program
      )
      expect(fileThatMakesExecaStartProgram({ file: 'other', options: { cwd } }, program)).toBe('other')
      expect(fileThatMakesExecaStartProgram({ file: 'own', options: {} }, program)).toBe('own')
      // A path, or a file that execa does not look up
      expect(fileThatMakesExecaStartProgram({ file: './own', options: { cwd } }, program)).toBe('./own')
      expect(fileThatMakesExecaStartProgram({ file: 'own', options: { cwd, shell: true } }, program)).toBe('own')
      expect(fileThatMakesExecaStartProgram({ file: 'own', options: { cwd, node: true } }, program)).toBe('own')
    }
  })
})
