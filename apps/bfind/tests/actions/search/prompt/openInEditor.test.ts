import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { openInEditor } from '../../../../src/actions/search/prompt/openInEditor'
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

describe(openInEditor.name, () => {
  beforeEach(() => {
    return os.runProgram.mockReset()
  })

  it('should start the editor for each file, in the background, without its flag to wait', async () => {
    os.command = 'code -w'
    await openInEditor(['/a/b.ts', '/c d/e.ts'])
    expect(os.runProgram.mock.calls).toEqual([
      ['code', ['/a/b.ts'], { background: true }],
      ['code', ['/c d/e.ts'], { background: true }],
    ])
  })

  it('should keep the other arguments of the command of the editor before the file', async () => {
    os.command = 'open -t'
    await openInEditor(['/a/b.ts'])
    expect(os.runProgram.mock.calls).toEqual([['open', ['-t', '/a/b.ts'], { background: true }]])
  })

  it('should start nothing for no files', async () => {
    await openInEditor([])
    expect(os.runProgram).not.toHaveBeenCalled()
  })
})
