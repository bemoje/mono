import { SHELL_SETUPS } from '../../../src/shell/shellSetups'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { installShellWrapper } from '../../../src/actions/shell/installShellWrapper'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import path from 'node:path'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { emptyWhenFree } from '../../helpers/emptyWhenFree'

/** The user, who is asked, and the profile that the shell has by default. */
const asked = vi.hoisted(() => {
  return { confirm: vi.fn(), profileOfShell: vi.fn() }
})

vi.mock('@clack/prompts', () => {
  return { confirm: asked.confirm }
})
vi.mock('../../../src/actions/shell/profileOfShell', () => {
  return { profileOfShell: asked.profileOfShell }
})

const BASH_LINE = SHELL_SETUPS.bash.profileLine
const POWERSHELL_LINE = SHELL_SETUPS.powershell.profileLine

describe(installShellWrapper.name, () => {
  const root = makeTempDir('installShellWrapper')
  const profile = path.join(root, 'profile')
  const print = vi.spyOn(console, 'log')
  const printed = () => {
    return print.mock.calls.flat().join('\n')
  }
  const isTerminal = { stdin: process.stdin.isTTY, stdout: process.stdout.isTTY }
  const setTerminal = ({ stdin, stdout }: typeof isTerminal) => {
    process.stdin.isTTY = stdin
    process.stdout.isTTY = stdout
  }

  beforeEach(async () => {
    await emptyWhenFree(root)
    print.mockReset()
    asked.confirm.mockReset().mockResolvedValue(true)
    asked.profileOfShell.mockReset()
    setTerminal({ stdin: true, stdout: true })
  })
  afterEach(() => {
    return setTerminal(isTerminal)
  })
  afterAll(() => {
    print.mockRestore()
    return removeWhenFree(root)
  })

  it('should make the file and its directory, and say how an open terminal loads it', async () => {
    const filepath = path.join(root, 'new dir', 'profile.ps1')
    await installShellWrapper('powershell', { profile: filepath, yes: true })
    expect(fs.readFileSync(filepath, 'utf8')).toBe(`${POWERSHELL_LINE}\n`)
    expect(printed()).toContain(`This line is added to ${filepath}:\n\n${POWERSHELL_LINE}\n`)
    expect(printed()).toContain(`loads it with: . '${filepath}'`)
    expect(asked.confirm).not.toHaveBeenCalled()
  })

  it.each([
    ['ends with a line break', 'a\r\nb\n', ''],
    ['does not', 'a\r\nb', '\n'],
    ['is empty', '', ''],
  ])('should add a line of its own to a file that %s, and change nothing else', async (_what, text, added) => {
    fs.writeFileSync(profile, text)
    await installShellWrapper('bash', { profile, yes: true })
    expect(fs.readFileSync(profile, 'utf8')).toBe(`${text}${added}${BASH_LINE}\n`)
  })

  it('should keep the bytes of a file of another code page, and write UTF-16 to one of it', async () => {
    const ansi = Buffer.from([0x23, 0xe6, 0x0a])
    fs.writeFileSync(profile, ansi)
    await installShellWrapper('powershell', { profile, yes: true })
    expect(fs.readFileSync(profile)).toEqual(Buffer.concat([ansi, Buffer.from(`${POWERSHELL_LINE}\n`)]))

    fs.writeFileSync(profile, '\uFEFF# æ', 'utf16le')
    await installShellWrapper('powershell', { profile, yes: true })
    expect(fs.readFileSync(profile, 'utf16le')).toBe(`\uFEFF# æ\n${POWERSHELL_LINE}\n`)
  })

  it('should fail for a file that it cannot read as text, and leave it', async () => {
    const bytes = Buffer.from('\uFEFFa', 'utf16le').swap16()
    fs.writeFileSync(profile, bytes)
    await expect(installShellWrapper('powershell', { profile, yes: true })).rejects.toThrow('add the line by hand')
    expect(fs.readFileSync(profile)).toEqual(bytes)
  })

  it('should change nothing where the line is already, also without a terminal', async () => {
    setTerminal({ stdin: false, stdout: false })
    for (const [text, encoding] of [
      [`x\n  ${BASH_LINE} # mine\n`, 'utf8'],
      [`\uFEFF${POWERSHELL_LINE}`, 'utf16le'],
    ] as const) {
      fs.writeFileSync(profile, text, encoding)
      await installShellWrapper('bash', { profile })
      expect(fs.readFileSync(profile, encoding)).toBe(text)
      expect(print.mock.lastCall).toEqual([
        `${profile} has a line with 'bfind shell' already. Nothing is changed.`,
      ])
    }
  })

  it('should ask first, and change nothing without a yes', async () => {
    for (const answer of [false, Symbol('cancelled')]) {
      asked.confirm.mockResolvedValue(answer)
      await installShellWrapper('bash', { profile })
      expect(fs.existsSync(profile)).toBe(false)
      expect(print.mock.lastCall).toEqual(['Nothing is changed.'])
    }
    asked.confirm.mockResolvedValue(true)
    await installShellWrapper('bash', { profile })
    expect(fs.readFileSync(profile, 'utf8')).toBe(`${BASH_LINE}\n`)
  })

  it('should not take an empty file name for the default profile', async () => {
    await expect(installShellWrapper('bash', { profile: '', yes: true })).rejects.toThrow('EISDIR')
    expect(asked.profileOfShell).not.toHaveBeenCalled()
  })

  it.each([
    { stdin: false, stdout: true },
    { stdin: true, stdout: false },
  ])('should fail without a terminal to ask in: %j', async (terminal) => {
    setTerminal(terminal)
    await expect(installShellWrapper('bash', { profile })).rejects.toThrow('there is no terminal to ask in')
    expect(fs.existsSync(profile)).toBe(false)
    expect(asked.confirm).not.toHaveBeenCalled()
  })

  it.each([
    ['powershell', '. $PROFILE'],
    ['bash', 'source ~/.bashrc'],
  ] as const)('should take the profile that %s has by default when none is given', async (shell, reload) => {
    asked.profileOfShell.mockResolvedValue(profile)
    await installShellWrapper(shell)
    expect(asked.profileOfShell).toHaveBeenCalledExactlyOnceWith(shell)
    expect(fs.readFileSync(profile, 'utf8')).toBe(`${SHELL_SETUPS[shell].profileLine}\n`)
    expect(printed()).toContain(`loads it with: ${reload}`)
  })
})
