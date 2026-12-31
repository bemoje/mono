import { ProgramNotFoundError } from '../../src/ProgramNotFoundError'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findProgramOfCallOrThrow } from '../../src/internal/findProgramOfCallOrThrow'
import { findProgramOnPathOfChild } from '../../src/internal/findProgramOnPathOfChild'
import { it } from 'vitest'
import { platform } from '../../src/internal/platform'
import { vi } from 'vitest'

describe(findProgramOfCallOrThrow.name, () => {
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should find the program of a call, node for a node call, and leave one under a shell to the shell', () => {
    expect(findProgramOfCallOrThrow({ file: 'git', options: {} })).toBe(findProgramOnPathOfChild('git', {}))
    expect(findProgramOfCallOrThrow({ file: 'a.js', options: { node: true } })).toBe(process.execPath)
    expect(findProgramOfCallOrThrow({ file: 'a.js', options: { node: true, nodePath: 'my-node' } })).toBe(
      'my-node'
    )
    expect(findProgramOfCallOrThrow({ file: 'echo hi', options: { shell: true } })).toBe('echo hi')
  })

  it('should throw before the start, the same on every system, for a program that is not there', () => {
    expect(() => {
      return findProgramOfCallOrThrow({ file: 'no-such-program', options: {} })
    }).toThrow('The program no-such-program is not found on the PATH.')
    expect(() => {
      return findProgramOfCallOrThrow({ file: './no/such-program', options: {} })
    }).toThrow(new ProgramNotFoundError('The program ./no/such-program is not found.'))
  })

  it('should say a path or a name by the rule of the lookup on each system: on Windows also `\\` and `:` make a path', () => {
    const find = (file: string) => {
      return () => {
        return findProgramOfCallOrThrow({ file, options: {} })
      }
    }
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(find('x:no-such-program')).toThrow('The program x:no-such-program is not found.')
    expect(find('a\\no-such-program')).toThrow('The program a\\no-such-program is not found.')
    vi.mocked(platform.isWindows).mockReturnValue(false)
    expect(find('x:no-such-program')).toThrow('The program x:no-such-program is not found on the PATH.')
    expect(find('a\\no-such-program')).toThrow('The program a\\no-such-program is not found on the PATH.')
  })
})
