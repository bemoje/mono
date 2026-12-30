import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { platform } from '../../src/internal/platform'
import { throwWhenCommandLineIsTooLongForWindows } from '../../src/internal/throwWhenCommandLineIsTooLongForWindows'
import { vi } from 'vitest'

const check = (program: string, fileArguments: string[], options: object = {}, file = program) => {
  return throwWhenCommandLineIsTooLongForWindows(program, { file, fileArguments, options })
}
// The length counted, from the message
const lengthOf = (program: string, fileArguments: string[], options: object = {}, file = program) => {
  try {
    check(program, fileArguments, options, file)
  } catch (error) {
    return Number(/is (\d+) characters/.exec((error as Error).message)![1])
  }
  return undefined
}
const PAD = 'x'.repeat(40_000)

describe(throwWhenCommandLineIsTooLongForWindows.name, () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('should count the command line as node quotes it, against the 32,767 characters that Windows starts', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(() => {
      return check('C:\\p.exe', ['x'.repeat(32_000)])
    }).not.toThrow()
    expect(() => {
      return check('C:\\p.exe', [PAD])
    }).toThrow(
      'The command line of C:\\p.exe is 40009 characters long: Windows starts a process with one of 32767 at most.'
    )
    // Quoted: an empty one, with a space, a quote, backslashes before a quote and at the end
    expect(lengthOf('C:\\p.exe', [PAD, '', 'a b', 'a"b', 'a\\"b', 'a b\\'])).toBe(40009 + 3 + 6 + 7 + 9 + 8)
  })

  it('should count a node call with its node options, those of this process by default', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(lengthOf('C:\\node.exe', [PAD], { node: true, nodeOptions: ['-x'] }, 'f.js')).toBe(11 + 3 + 5 + 40001)
    expect(lengthOf('C:\\node.exe', [PAD], { node: true }, 'f.js')).toBe(
      11 +
        process.execArgv.reduce((sum, option) => {
          return sum + option.length + 1
        }, 0) +
        5 +
        40001
    )
  })

  it('should count a .cmd or .bat file as execa escapes it for cmd.exe, against its 8,191 characters', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    vi.stubEnv('ComSpec', 'C:\\cmd.exe')
    const prefix = 'C:\\cmd.exe /q /d /e:on /v:off /s /c ""'.length
    expect(() => {
      return check('C:\\a.cmd', ['x'.repeat(8000)])
    }).not.toThrow()
    expect(() => {
      return check('C:\\a b.BAT', ['x'.repeat(8200)])
    }).toThrow(
      `The command line of C:\\a b.BAT is ${prefix + 11 + 8201} characters long: cmd.exe runs one of 8191 at most.`
    )
    // Escaped: an empty one, one with a backslash at the end, a quote after backslashes, a %, a space
    expect(lengthOf('C:\\a.cmd', [PAD, '', 'a\\', 'a\\"b', '%', 'a b'])).toBe(
      prefix + 8 + 40001 + 3 + 6 + 9 + 11 + 6
    )
    vi.stubEnv('ComSpec', undefined)
    expect(lengthOf('C:\\a.cmd', [PAD])).toBe('cmd.exe /q /d /e:on /v:off /s /c ""'.length + 8 + 40001)
  })

  it('should count what holds a detached child in a hidden console', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    const { execPath } = process
    process.execPath = 'C:\\node.exe'
    try {
      expect(() => {
        return check('C:\\p.exe', ['x'.repeat(32_500)])
      }).not.toThrow()
      expect(() => {
        return check('C:\\p.exe', ['x'.repeat(32_500)], { detached: true })
      }).toThrow('Windows starts a process with one of 32767 at most.')
      expect(() => {
        return check('C:\\p.exe', ['x'.repeat(31_000)], { detached: true })
      }).not.toThrow()
    } finally {
      process.execPath = execPath
    }
  })

  it('should leave out a call under a shell or with its own quoting, and other systems', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(() => {
      return check('C:\\p.exe', [PAD], { shell: true })
    }).not.toThrow()
    expect(() => {
      return check('C:\\p.exe', [PAD], { windowsVerbatimArguments: true })
    }).not.toThrow()
    vi.mocked(platform.isWindows).mockReturnValue(false)
    expect(() => {
      return check('/p', [PAD])
    }).not.toThrow()
  })
})
