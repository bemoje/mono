import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { openWithCommand } from '../../../src/actions/search/openWithCommand'
import path from 'node:path'
import { vi } from 'vitest'

const os = vi.hoisted(() => {
  return { runProgram: vi.fn() }
})

// No program in a test: what would be started is looked at
vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: os.runProgram }
})

const OPTIONS = { background: true, reject: false } as const

// As a program is given a path: absolute, with a drive and backslashes on Windows
const abs = (fspath: string) => {
  return path.resolve(fspath)
}

describe(openWithCommand.name, () => {
  // Not returned: a hook that gives a function runs it after the test
  beforeEach(() => {
    os.runProgram.mockReset()
  })

  /** What the program is given, each time it is started. */
  const argsStarted = () => {
    return os.runProgram.mock.calls.map(([, args]) => {
      return args
    })
  }

  it('should start the program once for each file, in the background, with its path after its arguments', () => {
    openWithCommand(['code', '-n'], ['/a/b.ts', '/c d/e.ts'], new Map())
    expect(os.runProgram.mock.calls).toEqual([
      ['code', ['-n', abs('/a/b.ts')], OPTIONS],
      ['code', ['-n', abs('/c d/e.ts')], OPTIONS],
    ])
  })

  it('should open VS Code at the place of a file that has one', () => {
    openWithCommand(['code'], ['C:/a/b.ts', '/c.ts'], new Map([['C:/a/b.ts', '250:15']]))
    expect(argsStarted()).toEqual([['-g', `${abs('C:/a/b.ts')}:250:15`], [abs('/c.ts')]])
  })

  it('should give a program that takes no place the path alone', () => {
    for (const program of ['notepad', 'xdg-open']) {
      os.runProgram.mockReset()
      openWithCommand([program], ['/a/b.ts'], new Map([['/a/b.ts', '2:3']]))
      expect(argsStarted(), program).toEqual([[abs('/a/b.ts')]])
    }
  })

  it('should give a relative path as absolute, so one that starts with a dash is no option', () => {
    openWithCommand(['code'], ['-r.ts', '--wait', 'src/a.ts'], new Map([['-r.ts', '2:3']]))
    expect(argsStarted()).toEqual([['-g', `${abs('-r.ts')}:2:3`], [abs('--wait')], [abs('src/a.ts')]])
  })

  it.runIf(process.platform === 'win32')(
    'should give a path with backslashes on Windows, where a slash starts an option',
    () => {
      openWithCommand(['explorer'], ['//server/share/a.ts', 'C:/a/b.ts'], new Map())
      expect(argsStarted()).toEqual([['\\\\server\\share\\a.ts'], ['C:\\a\\b.ts']])
    }
  )

  it('should give VS Code no place for a path that it would split at a colon', () => {
    const fspaths = ['/a/notes:7', '/a/b:2:c.ts', '/a/b:']
    openWithCommand(
      ['code'],
      fspaths,
      new Map(
        fspaths.map((fspath) => {
          return [fspath, '2:3']
        })
      )
    )
    expect(argsStarted()).toEqual(
      fspaths.map((fspath) => {
        return [abs(fspath)]
      })
    )
  })

  it('should start nothing for no files', () => {
    openWithCommand(['code'], [], new Map())
    expect(os.runProgram).not.toHaveBeenCalled()
  })

  it('should throw what starting a program that there is not throws', () => {
    os.runProgram.mockImplementation(() => {
      throw new Error('nope is not found')
    })
    expect(() => {
      return openWithCommand(['nope'], ['/a.ts'], new Map())
    }).toThrow('nope is not found')
  })
})
