import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { openInEditor } from '../../../src/actions/open/openInEditor'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runProgram')

describe(openInEditor.name, () => {
  it('should start the program in the background with the directory as the last argument', async () => {
    await openInEditor('/r/my repo', 'code -n')
    expect(runProgram).toHaveBeenCalledExactlyOnceWith('code', ['-n', '/r/my repo'], { background: true })
  })

  it('should throw an error that names ideLaunchCommand for a program that is not found', async () => {
    const notFound = new Error('The program nope is not found on the PATH.')
    vi.mocked(runProgram).mockImplementation(() => {
      throw notFound
    })
    await expect(openInEditor('/r/mono', 'nope -n')).rejects.toMatchObject({
      message:
        'Could not start ideLaunchCommand of the config, "nope -n": The program nope is not found on the PATH. Set it with "orepo config edit".',
      cause: notFound,
    })
  })
})
