import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { endEveryProcessWhoseEnvironmentHoldsVariable } from '../../src/internal/endEveryProcessWhoseEnvironmentHoldsVariable'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const procDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'proc-'))
const writeEnviron = (entry: string, environment?: string) => {
  fs.mkdirSync(path.join(procDirectory, entry))
  if (environment !== undefined) {
    fs.writeFileSync(path.join(procDirectory, entry, 'environ'), environment)
  }
}

describe(endEveryProcessWhoseEnvironmentHoldsVariable.name, () => {
  afterAll(() => {
    return removeWhenFree(procDirectory)
  })

  it('should SIGKILL every other process whose environment holds the variable, and pass what cannot be read', () => {
    writeEnviron('11', 'MARK=1\0A=1\0')
    writeEnviron('12', 'A=1\0MARK=1\0')
    writeEnviron('13', 'A=MARK=1\0NOT_MARK=1\0MARKED=1\0')
    writeEnviron('14')
    writeEnviron('15', 'MARK=1\0')
    writeEnviron(String(process.pid), 'MARK=1\0')
    writeEnviron('self', 'MARK=1\0')
    const kill = vi.spyOn(process, 'kill').mockImplementation((pid) => {
      if (pid === 15) {
        throw Object.assign(new Error('ESRCH'), { code: 'ESRCH', syscall: 'kill' })
      }
      return true
    })
    try {
      endEveryProcessWhoseEnvironmentHoldsVariable('MARK', procDirectory)
      expect(kill.mock.calls.sort()).toEqual([
        [11, 'SIGKILL'],
        [12, 'SIGKILL'],
        [15, 'SIGKILL'],
      ])
    } finally {
      kill.mockRestore()
    }
  })

  it('should throw what is no failure of a call of the system', () => {
    const kill = vi.spyOn(process, 'kill').mockImplementation(() => {
      throw new TypeError('broken')
    })
    try {
      expect(() => {
        endEveryProcessWhoseEnvironmentHoldsVariable('MARK', procDirectory)
      }).toThrow('broken')
    } finally {
      kill.mockRestore()
    }
  })
})
