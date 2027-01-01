import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { handCommandToShell } from '../../src/shell/handCommandToShell'
import { it } from 'vitest'
import { makeTempDir } from '../helpers/makeTempDir'
import { vi } from 'vitest'

describe(handCommandToShell.name, () => {
  const root = makeTempDir('handCommandToShell')
  const commandFile = `${root}/command`
  const written = () => {
    return fs.readFileSync(commandFile, 'utf8')
  }
  const tellError = vi.spyOn(console, 'error')
  beforeEach(() => {
    fs.emptyDirSync(root)
    fs.writeFileSync(commandFile, '')
    vi.stubEnv('BFIND_COMMAND_FILE', commandFile)
    vi.stubEnv('BFIND_SHELL', 'bash')
    tellError.mockReset()
  })
  afterEach(() => {
    return vi.unstubAllEnvs()
  })
  afterAll(() => {
    tellError.mockRestore()
    fs.removeSync(root)
  })

  it('should write the command line to the file, as the shell of the wrapper reads it', () => {
    handCommandToShell(['-f', `it's`, 'æ'])
    expect(written()).toBe(`bfind -f 'it'\\''s' 'æ'`)
    fs.writeFileSync(commandFile, '')
    vi.stubEnv('BFIND_SHELL', 'powershell')
    handCommandToShell(['-f', `it's`])
    expect(written()).toBe(`bfind -f 'it''s'`)
  })

  it.each([undefined, '', 'zsh', 'Bash'])('should write nothing for the shell %s', (shell) => {
    vi.stubEnv('BFIND_SHELL', shell)
    handCommandToShell(['-A'])
    expect(written()).toBe('')
  })

  it('should make no file where none is named, or none is there', () => {
    vi.stubEnv('BFIND_COMMAND_FILE', undefined)
    handCommandToShell(['-A'])
    expect(written()).toBe('')
    vi.stubEnv('BFIND_COMMAND_FILE', `${root}/none`)
    handCommandToShell(['-A'])
    expect(fs.readdirSync(root)).toEqual(['command'])
  })

  it.each(['a\nb', 'a\rb', 'a\0b', '\u001B[A', '\u0085'])(
    'should write nothing for a word with the control character of %j, in any shell',
    (word) => {
      for (const shell of ['bash', 'powershell']) {
        vi.stubEnv('BFIND_SHELL', shell)
        handCommandToShell(['-f', 'x', word])
        expect(written()).toBe('')
      }
    }
  )

  it('should write nothing for PowerShell with a word that it makes the home directory of', () => {
    vi.stubEnv('BFIND_SHELL', 'powershell')
    for (const word of ['~', '~/a', '~\\a', '~/a" b"']) {
      handCommandToShell(['-c', word])
      expect(written()).toBe('')
    }
    handCommandToShell(['-f', '~a'])
    expect(written()).toBe(`bfind -f '~a'`)
  })

  it('should go on when it cannot write, and tell of it only when debugging', () => {
    vi.stubEnv('BFIND_COMMAND_FILE', root)
    handCommandToShell(['-A'])
    expect(tellError).not.toHaveBeenCalled()
    handCommandToShell(['-A'], { isDebugging: true })
    expect(tellError).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ code: 'EISDIR' }))
  })
})
