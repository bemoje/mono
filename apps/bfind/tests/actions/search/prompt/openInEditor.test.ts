import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { openInEditor } from '../../../../src/actions/search/prompt/openInEditor'
import upath from 'upath'
import { vi } from 'vitest'

const os = vi.hoisted(() => {
  return { command: 'code -w', runProgram: vi.fn() }
})

// No editor in a test: what would be started is looked at
vi.mock('@bemoje/os/defaultOpenInEditorCommand', () => {
  return {
    defaultOpenInEditorCommand: () => {
      return os.command
    },
  }
})
vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: os.runProgram }
})

// As the editor is given a path: absolute, with a drive on Windows
const abs = (fspath: string) => {
  return upath.resolve(fspath)
}

describe(openInEditor.name, () => {
  beforeEach(() => {
    return os.runProgram.mockReset()
  })

  it('should start the editor for each file, in the background, without its flag to wait', () => {
    os.command = 'code -w'
    openInEditor(['/a/b.ts', '/c d/e.ts'])
    expect(os.runProgram.mock.calls).toEqual([
      ['code', [abs('/a/b.ts')], { background: true }],
      ['code', [abs('/c d/e.ts')], { background: true }],
    ])
  })

  it('should keep the other arguments of the command of the editor before the file', () => {
    os.command = 'open -t'
    openInEditor(['/a/b.ts'])
    expect(os.runProgram.mock.calls).toEqual([['open', ['-t', abs('/a/b.ts')], { background: true }]])
  })

  it('should open VS Code at the place of a file that has one', () => {
    os.command = 'code -w'
    openInEditor(['C:/a/b.ts', '/c.ts'], new Map([['C:/a/b.ts', '250:15']]))
    expect(os.runProgram.mock.calls).toEqual([
      ['code', ['-g', `${abs('C:/a/b.ts')}:250:15`], { background: true }],
      ['code', [abs('/c.ts')], { background: true }],
    ])
  })

  it('should give an editor that takes no place the path alone', () => {
    for (const command of ['notepad', 'open -t', 'xdg-open']) {
      os.command = command
      os.runProgram.mockReset()
      openInEditor(['/a/b.ts'], new Map([['/a/b.ts', '2:3']]))
      expect(os.runProgram.mock.calls[0][1].at(-1), command).toBe(abs('/a/b.ts'))
    }
  })

  it('should start the editor for every file before any of them has ended', () => {
    os.command = 'code -w'
    openInEditor(['/a.ts', '/b.ts', '/c.ts'])
    expect(os.runProgram).toHaveBeenCalledTimes(3)
  })

  it('should give a relative path as absolute, so one that starts with a dash is no option', () => {
    os.command = 'code -w'
    openInEditor(['-r.ts', '--wait', 'src/a.ts'], new Map([['-r.ts', '2:3']]))
    expect(
      os.runProgram.mock.calls.map(([, args]) => {
        return args
      })
    ).toEqual([['-g', `${abs('-r.ts')}:2:3`], [abs('--wait')], [abs('src/a.ts')]])
  })

  it('should give VS Code no place for a path that it would split at a colon', () => {
    os.command = 'code -w'
    const fspaths = ['/a/notes:7', '/a/b:2:c.ts', '/a/b:']
    openInEditor(
      fspaths,
      new Map(
        fspaths.map((fspath) => {
          return [fspath, '2:3']
        })
      )
    )
    expect(
      os.runProgram.mock.calls.map(([, args]) => {
        return args
      })
    ).toEqual(
      fspaths.map((fspath) => {
        return [abs(fspath)]
      })
    )
  })

  it('should start nothing for no files', () => {
    openInEditor([])
    expect(os.runProgram).not.toHaveBeenCalled()
  })
})
