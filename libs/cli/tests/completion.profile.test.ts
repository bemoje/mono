import { Command } from '../src/Command'
import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { completion } from '../src/completion'
import { describe } from 'vitest'
import { env } from '../src/env'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from './helpers/makeTempDir'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { vi } from 'vitest'

/** What PowerShell says that the path of its profile is. No test starts a process. */
const runProgram = vi.hoisted(() => {
  return vi.fn()
})

vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram }
})

const START = '# >>> app completion >>>'
const END = '# <<< app completion <<<'

const ps = (name: string, command: string) => {
  return `${name} ${command} powershell | Out-String | Invoke-Expression`
}
const checked = (name: string, command: string) => {
  return `if (Get-Command ${name} -ErrorAction SilentlyContinue) { ${ps(name, command)} }`
}
const LINE = checked('app', 'completion print')
const BLOCK = `${START}\n${LINE}\n${END}\n`
const BASH_LINE = 'command -v app >/dev/null && eval "$(app completion print bash)"'

const utf16 = (text: string) => {
  return Buffer.from(`\uFEFF${text}`, 'utf16le')
}

const root = makeTempDir()
const profile = path.join(root, 'profile')
const log = vi.fn()

/** Runs a command line on the profile of the test, and gives what the app logs. */
async function run(command: string, ...words: string[]): Promise<string> {
  log.mockClear()
  const cli = new Command('app')
    .setAliases('ap')
    .use(completion({ formerName: 'shell' }))
    .setLogger({ ...console, log })
  const named = words.length ? words : ['--profile', profile, '-y']
  await cli.parseArgv([...command.split(' '), ...named]).execute()
  return log.mock.calls.flat().join('\n')
}

/** Gives what the profile holds after a command, when `before` is what it held before. */
async function after(command: string, before: string | Buffer | undefined): Promise<Buffer | undefined> {
  fs.rmSync(profile, { force: true })
  if (before !== undefined) {
    fs.writeFileSync(profile, before)
  }
  await run(command)
  return fs.existsSync(profile) ? fs.readFileSync(profile) : undefined
}

const textAfter = async (command: string, before: string | undefined) => {
  return (await after(command, before))?.toString()
}

const isTerminal = { stdin: process.stdin.isTTY, stdout: process.stdout.isTTY }
const setTerminal = ({ stdin, stdout }: typeof isTerminal) => {
  process.stdin.isTTY = stdin
  process.stdout.isTTY = stdout
}

beforeEach(() => {
  fs.rmSync(profile, { force: true })
  runProgram.mockReset()
})
afterEach(() => {
  setTerminal(isTerminal)
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})
afterAll(() => {
  return removeWhenFree(root)
})

describe('completion install', () => {
  it.each([
    ['no file', undefined, BLOCK],
    ['an empty file', '', BLOCK],
    ['other lines', 'a\nb\n', `a\nb\n${BLOCK}`],
    // the space says that the install also added the line end before the block
    ['no last line end', 'a\nb', `a\nb\n${BLOCK.replace(/\n$/, ' \n')}`],
    ['CRLF', 'a\r\nb\r\n', `a\r\nb\r\n${BLOCK.replaceAll('\n', '\r\n')}`],
    ['a byte order mark of UTF-8', '\uFEFF# æ\n', `\uFEFF# æ\n${BLOCK}`],
  ])('should add the block after %s, once', async (_what, before, written) => {
    expect(await textAfter('completion install powershell', before)).toBe(written)
    expect(await run('completion install powershell')).toBe(
      `${profile} already has this completion. Nothing is changed.`
    )
    expect(fs.readFileSync(profile, 'utf8')).toBe(written)
  })

  it('should write UTF-16 LE to a file that is in it', async () => {
    const written = BLOCK.replaceAll('\n', '\r\n')
    expect(await after('completion install powershell', utf16('# æ\r\n'))).toEqual(utf16(`# æ\r\n${written}`))
  })

  it.each([
    ['a block of an earlier version', `a\n${START}\nold\nlines\n${END}\nz\n`, `a\n${BLOCK}z\n`],
    ['a block that is indented', `  ${START}\n  ${LINE}\n  ${END}\n`, BLOCK],
    ['a line of completion', `a\n${checked('app', 'completion')}\nz\n`, `a\n${BLOCK}z\n`],
    ['a line of the former name', `a\n${checked('app', 'shell')}\nz\n`, `a\n${BLOCK}z\n`],
    ['a bare line of an alias', `${ps('ap', 'shell')}  \nz\n`, `${BLOCK}z\n`],
    ['the line without its comments', `${LINE}\n`, BLOCK],
    ['a block and a line of before', `${checked('app', 'shell')}\n${BLOCK}z\n`, `${BLOCK}z\n`],
    ['two lines of before', `${ps('app', 'shell')}\na\n${ps('app', 'completion')}`, `${BLOCK}a\n`],
    ['a last line of before with no end', `a\r\n${ps('app', 'shell')}`, `a\r\n${BLOCK.replaceAll('\n', '\r\n')}`],
  ])('should put the block in the place of %s, and change nothing else', async (_what, before, written) => {
    expect(await textAfter('completion install powershell', before)).toBe(written)
  })

  it('should leave what is no line of the app, or is part of what is around it', async () => {
    const own = [
      `# ${ps('app', 'shell')}`,
      `  ${ps('app', 'shell')}`,
      `${ps('app', 'shell')} # mine`,
      ps('x', 'shell'),
    ]
    const before = `${own.join('\n')}\n`
    expect(await textAfter('completion install powershell', before)).toBe(`${before}${BLOCK}`)
  })

  const sh = 'eval "$(app shell bash)"'
  it.each([
    ['powershell', 'a here-string', `$a = @'\n${ps('app', 'shell')}\n'@\n`],
    ['powershell', 'a comment of more lines', `<# it's\n${ps('app', 'shell')}\n#>\n`],
    ['powershell', 'a pipe that goes on', `1 |\n${ps('app', 'shell')}\n`],
    ['bash', 'a here-document', `cat <<'EOF' # it's\n${sh}\nEOF\n`],
    ['bash', 'a quoted text', `alias a='\n${sh}\n'\n`],
    ['bash', 'the one thing an if does', `if true; then # it's\n\n# app\n${sh}\nfi\n`],
    ['bash', 'a line that goes on', `command -v app && \\\n${sh}\n`],
  ])('should leave a line of %s that is part of %s, and say so', async (shell, _what, before) => {
    const line = before.split('\n').findIndex((text) => {
      return text === sh || text === ps('app', 'shell')
    })
    const block = shell === 'bash' ? `${START}\n${BASH_LINE}\n${END}\n` : BLOCK
    expect(await textAfter(`completion install ${shell}`, before)).toBe(`${before}${block}`)
    expect(log.mock.calls.flat().join('\n')).toContain(
      `Line ${line + 1} is not changed: it holds other text too, or continues another line.`
    )
    expect(await run(`completion uninstall ${shell}`)).toContain(
      `Line ${line + 1} is not changed: it holds other text too, or continues another line.`
    )
    expect(fs.readFileSync(profile, 'utf8')).toBe(before)
    expect(await run(`completion uninstall ${shell}`)).toContain('has no line of app to take out')
  })

  it('should not take a block within a text for its own', async () => {
    const before = `$a = @'\n${BLOCK}'@\n`
    for (const command of ['install', 'uninstall']) {
      await expect(textAfter(`completion ${command} powershell`, before)).rejects.toThrow('on line 2 and 4')
      expect(fs.readFileSync(profile, 'utf8')).toBe(before)
    }
  })

  it('should put the block after a text that it is no part of', async () => {
    const before = `$a = @"\nit's\n"@\n$b = 'it''s' # don't\n${ps('app', 'shell')}\n`
    const written = before.replace(`${ps('app', 'shell')}\n`, BLOCK)
    expect(await textAfter('completion install powershell', before)).toBe(written)
  })

  it('should refuse a name that would end the comment of the block', async () => {
    const cli = new Command('a\nrun').use(completion())
    await expect(
      cli.parseArgv(['completion', 'install', 'bash', '--profile', profile, '-y']).execute()
    ).rejects.toThrow('a control character')
    expect(fs.existsSync(profile)).toBe(false)
  })

  it('should show what it writes, where, in place of what, and how an open terminal loads it', async () => {
    fs.writeFileSync(profile, `${ps('app', 'shell')}\n`)
    const shown = await run('completion install powershell')
    expect(shown).toContain(`This is written to ${profile}:\n\n${BLOCK}`)
    expect(shown).toContain(`In place of:\n\n${ps('app', 'shell')}\n`)
    expect(shown).toContain(`In an open one, run: . '${profile}'`)
  })

  it('should install the line of bash, also by the former name', async () => {
    fs.writeFileSync(profile, 'eval "$(app shell bash)"\n')
    const shown = await run('shell install bash')
    expect(fs.readFileSync(profile, 'utf8')).toBe(`${START}\n${BASH_LINE}\n${END}\n`)
    expect(shown).toContain(`In an open one, run: source '${profile}'`)
  })

  it('should make the directory of a profile that has none', async () => {
    const filepath = path.join(root, 'new dir', 'rc')
    await run('completion install bash', '--profile', filepath, '--yes')
    expect(fs.readFileSync(filepath, 'utf8')).toBe(`${START}\n${BASH_LINE}\n${END}\n`)
  })

  it.each([
    ['no UTF-8', Buffer.from([0x23, 0xe6, 0x0a])],
    ['UTF-16 BE', Buffer.from('\uFEFFa', 'utf16le').swap16()],
    ['UTF-16 LE without a mark', Buffer.from('a', 'utf16le')],
    ['half a character of UTF-16', Buffer.concat([utf16('a'), Buffer.from([0x61])])],
  ])('should leave a file of %s, and show the block to add by hand', async (_what, bytes) => {
    await expect(after('completion install powershell', bytes)).rejects.toThrow(
      `add these lines by hand:\n\n${BLOCK.trimEnd()}`
    )
    await expect(run('completion uninstall powershell')).rejects.toThrow(`from '${START}' to '${END}'`)
    expect(fs.readFileSync(profile)).toEqual(bytes)
  })

  it.each([
    ['a start with no end', `${START}\n${LINE}\n`, `'${START}' on line 1, and '${END}' nowhere`],
    ['an end with no start', `a\n${END}\n`, `'${START}' nowhere, and '${END}' on line 2`],
    ['an end before the start', `${END}\n${START}\n`, `'${START}' on line 2, and '${END}' on line 1`],
    ['two blocks', `${BLOCK}${BLOCK}`, `'${START}' on line 1 and 4, and '${END}' on line 3 and 6`],
  ])('should not guess at %s, and say what it found', async (_what, text, found) => {
    for (const command of ['install', 'uninstall']) {
      await expect(textAfter(`completion ${command} powershell`, text)).rejects.toThrow(`${profile} has ${found}`)
      expect(fs.readFileSync(profile, 'utf8')).toBe(text)
    }
  })

  it('should not take an empty file name for the default profile', async () => {
    await expect(run('completion install bash', '--profile', '', '-y')).rejects.toThrow('EISDIR')
    expect(runProgram).not.toHaveBeenCalled()
  })
})

describe('the write', () => {
  const copy = `${profile}.before-completion`
  const fullDisk = () => {
    return Object.assign(new Error('no space left'), { code: 'ENOSPC' })
  }
  afterEach(() => {
    fs.rmSync(copy, { force: true })
  })

  it('should keep the other names of the file, and leave no copy', async () => {
    const other = path.join(root, 'other')
    fs.writeFileSync(other, 'a\n')
    fs.linkSync(other, profile)
    await run('completion install powershell')
    expect(fs.readFileSync(other, 'utf8')).toBe(`a\n${BLOCK}`)
    expect(fs.existsSync(copy)).toBe(false)
  })

  it.skipIf(process.platform === 'win32')(
    'should write to what a link leads to, and make none that is not there (skipped on Windows, where a link takes rights)',
    async () => {
      const target = path.join(root, 'target')
      fs.symlinkSync(target, profile)
      await expect(run('completion install powershell')).rejects.toThrow('ENOENT')
      fs.writeFileSync(target, 'a\n')
      await run('completion install powershell')
      expect(fs.lstatSync(profile).isSymbolicLink()).toBe(true)
      expect(fs.readFileSync(target, 'utf8')).toBe(`a\n${BLOCK}`)
    }
  )

  it('should change nothing of a file that is read only', async () => {
    fs.writeFileSync(profile, 'a\n')
    vi.spyOn(fs, 'openSync').mockImplementationOnce(() => {
      throw Object.assign(new Error('not permitted'), { code: 'EPERM' })
    })
    await expect(run('completion install powershell')).rejects.toThrow('not permitted')
    expect(fs.readFileSync(profile, 'utf8')).toBe('a\n')
  })

  it('should change nothing where the copy cannot be made', async () => {
    const { openSync } = fs
    vi.spyOn(fs, 'openSync').mockImplementation((...args) => {
      if (args[0] === copy) {
        throw Object.assign(new Error('no right to the directory'), { code: 'EACCES' })
      }
      return openSync(...args)
    })
    await expect(textAfter('completion install powershell', 'a\n')).rejects.toThrow('no right to the directory')
    expect(fs.readFileSync(profile, 'utf8')).toBe('a\n')
  })

  it('should change nothing where a change before broke off, and name the copy', async () => {
    fs.writeFileSync(copy, 'whole\n')
    await expect(textAfter('completion install powershell', 'half')).rejects.toThrow(`${copy} is there`)
    expect(fs.readFileSync(profile, 'utf8')).toBe('half')
    expect(fs.readFileSync(copy, 'utf8')).toBe('whole\n')
  })

  // the app writes the copy, then the profile, and then the old profile again
  it.each([
    ['the copy', 1],
    ['the profile', 2],
  ])('should leave the profile as it was, and no copy, where the disk is full at %s', async (_what, failing) => {
    const { writeSync } = fs
    let writes = 0
    vi.spyOn(fs, 'writeSync').mockImplementation(((...args: Parameters<typeof writeSync>) => {
      if (++writes === failing) {
        // a part of the content is written before the disk is full
        writeSync(args[0], Buffer.from('#'), 0, 1, 0)
        throw fullDisk()
      }
      return writeSync(...args)
    }) as typeof writeSync)
    await expect(textAfter('completion install powershell', 'a\nb\n')).rejects.toThrow('no space left')
    expect(fs.readFileSync(profile, 'utf8')).toBe('a\nb\n')
    expect(fs.existsSync(copy)).toBe(false)
  })

  it('should keep the copy, and name it, where what was there cannot be put back', async () => {
    const { writeSync } = fs
    let writes = 0
    vi.spyOn(fs, 'writeSync').mockImplementation(((...args: Parameters<typeof writeSync>) => {
      if (++writes > 1) {
        throw fullDisk()
      }
      return writeSync(...args)
    }) as typeof writeSync)
    await expect(textAfter('completion install powershell', 'a\n')).rejects.toThrow(`What it held is in ${copy}`)
    expect(fs.readFileSync(copy, 'utf8')).toBe('a\n')
  })

  it('should leave no half of a new file', async () => {
    vi.spyOn(fs, 'writeSync').mockImplementation(() => {
      throw fullDisk()
    })
    await expect(run('completion install powershell')).rejects.toThrow('no space left')
    expect(fs.existsSync(profile)).toBe(false)
  })
})

describe('completion uninstall', () => {
  it.each(['a', 'a\r\nb', 'a\n', 'a\n\n', '\n', ''])(
    'should leave %j as it was before the install',
    async (before) => {
      await textAfter('completion install powershell', before)
      // it is installed twice, and taken out once
      await run('completion install powershell')
      await run('completion uninstall powershell')
      expect(fs.readFileSync(profile, 'utf8')).toBe(before)
    }
  )

  it('should keep the line end it added where lines came after the block', async () => {
    await textAfter('completion install powershell', 'a')
    fs.appendFileSync(profile, 'z')
    await run('completion uninstall powershell')
    expect(fs.readFileSync(profile, 'utf8')).toBe('a\nz')
  })

  it('should not take out a block that an if of bash is not whole without', async () => {
    const before = `if true; then\n${START}\nold\n${END}\nfi\n`
    await expect(textAfter('completion uninstall bash', before)).rejects.toThrow(
      `'${START}' on line 2 inside a command`
    )
    expect(fs.readFileSync(profile, 'utf8')).toBe(before)
  })

  it.each([
    ['the block', `a\n${BLOCK}z\n`, 'a\nz\n'],
    ['a block at the end of a CRLF file', `a\r\n${BLOCK.replaceAll('\n', '\r\n')}`, 'a\r\n'],
    ['a line of before', `a\n${checked('app', 'shell')}\nz`, 'a\nz'],
    ['a block and a line of before', `${BLOCK}z\n${ps('ap', 'completion')}\n`, 'z\n'],
    ['a block that is all there is', BLOCK, ''],
  ])('should take out %s, and nothing else', async (_what, before, kept) => {
    expect(await textAfter('completion uninstall powershell', before)).toBe(kept)
  })

  it('should keep a file in UTF-16 LE so, and show what is taken out', async () => {
    const before = utf16(`# æ\r\n${BLOCK}`)
    expect(await after('completion uninstall powershell', before)).toEqual(utf16('# æ\r\n'))
    fs.writeFileSync(profile, BLOCK)
    expect(await run('completion uninstall powershell')).toContain(`This is taken out of ${profile}:\n\n${BLOCK}`)
  })

  it.each([
    ['no file', undefined],
    ['no line of the app', 'a\n'],
  ])('should say so and change nothing where there is %s, also without a terminal', async (_what, before) => {
    setTerminal({ stdin: false, stdout: false })
    if (before !== undefined) {
      fs.writeFileSync(profile, before)
    }
    const shown = await run('completion uninstall powershell', '--profile', profile)
    expect(shown).toBe(`${profile} has no line of app to take out. Nothing is changed.`)
    expect(fs.existsSync(profile)).toBe(before !== undefined)
  })
})

describe('the asking', () => {
  /** Sets a terminal in which the user gives this answer. Without an answer, the user closes the prompt. */
  const answering = (answer: string | undefined) => {
    setTerminal({ stdin: true, stdout: true })
    const close = vi.fn<() => void>()
    const terminal = {
      once: (_event: string, listener: () => void) => {
        close.mockImplementation(listener)
      },
      question: (_question: string, answered: (text: string) => void) => {
        if (answer === undefined) {
          close()
        } else {
          answered(answer)
        }
      },
      close,
    }
    vi.spyOn(readline, 'createInterface').mockReturnValue(terminal as never)
  }

  it.each(['n', '', 'nope', undefined])('should change nothing at the answer %j', async (answer) => {
    for (const [command, before] of [
      ['install', 'a\n'],
      ['uninstall', BLOCK],
    ]) {
      answering(answer)
      fs.writeFileSync(profile, before)
      expect(await run(`completion ${command} powershell`, '--profile', profile)).toContain('Nothing is changed.')
      expect(fs.readFileSync(profile, 'utf8')).toBe(before)
    }
  })

  it.each(['y', ' Yes '])('should write at the answer %j', async (answer) => {
    answering(answer)
    await run('completion install powershell', '--profile', profile)
    expect(fs.readFileSync(profile, 'utf8')).toBe(BLOCK)
  })

  it('should not write over what was changed while it asked', async () => {
    for (const before of ['a\n', undefined]) {
      fs.rmSync(profile, { force: true })
      if (before !== undefined) {
        fs.writeFileSync(profile, before)
      }
      answering('y')
      log.mockImplementation((text: string) => {
        if (text.startsWith('This is written')) {
          fs.writeFileSync(profile, 'mine\n')
        }
      })
      await expect(run('completion install powershell', '--profile', profile)).rejects.toThrow('was changed')
      expect(fs.readFileSync(profile, 'utf8')).toBe('mine\n')
      log.mockReset()
    }
  })

  it('should take neither the answer nor the file from the environment', async () => {
    setTerminal({ stdin: false, stdout: false })
    vi.stubEnv('HOME', path.join(root, 'home'))
    vi.stubEnv('APP_COMPLETION_INSTALL_YES', '1')
    vi.stubEnv('APP_COMPLETION_INSTALL_PROFILE', profile)
    const install = (...words: string[]) => {
      const cli = new Command('app').use(env({ prefix: 'APP' })).use(completion())
      cli.setLogger({ ...console, log })
      return cli.parseArgv(['completion', 'install', 'bash', ...words]).execute()
    }
    await expect(install()).rejects.toThrow('no terminal to ask in')
    await install('-y')
    expect(fs.existsSync(profile)).toBe(false)
    expect(fs.existsSync(path.join(root, 'home', '.bashrc'))).toBe(true)
  })

  it.each([
    { stdin: false, stdout: true },
    { stdin: true, stdout: false },
  ])('should fail without a terminal to ask in: %j', async (terminal) => {
    setTerminal(terminal)
    const asked = vi.spyOn(readline, 'createInterface')
    await expect(run('completion install bash', '--profile', profile)).rejects.toThrow('no terminal to ask in')
    expect(fs.existsSync(profile)).toBe(false)
    expect(asked).not.toHaveBeenCalled()
  })
})

describe('the default profile', () => {
  const printed = (filepath: string) => {
    return { stdout: Buffer.from(filepath, 'utf8').toString('base64') }
  }

  it('should be .bashrc of the home directory for bash', async () => {
    vi.stubEnv('HOME', root)
    const shown = await run('completion install bash', '-y')
    expect(fs.readFileSync(path.join(root, '.bashrc'), 'utf8')).toBe(`${START}\n${BASH_LINE}\n${END}\n`)
    expect(shown).toContain('In an open one, run: source ~/.bashrc')
    expect(runProgram).not.toHaveBeenCalled()
  })

  it('should be that of the user for bash where HOME is not set', async () => {
    vi.stubEnv('HOME', '')
    vi.spyOn(os, 'homedir').mockReturnValue(path.join(root, 'user'))
    // if this fails, the next line would change the real profile of the user
    expect(os.homedir()).toBe(path.join(root, 'user'))
    await run('completion install bash', '-y')
    expect(fs.existsSync(path.join(root, 'user', '.bashrc'))).toBe(true)
  })

  it('should be what PowerShell 7 says it is, which runs no profile for it', async () => {
    const filepath = path.join(root, 'Søren', 'profile.ps1')
    runProgram.mockResolvedValue(printed(filepath))
    const shown = await run('completion install powershell', '-y')
    expect(fs.readFileSync(filepath, 'utf8')).toBe(BLOCK)
    expect(shown).toContain('In an open one, run: . $PROFILE')
    expect(runProgram).toHaveBeenCalledExactlyOnceWith(
      'pwsh',
      ['-NoProfile', '-NonInteractive', '-Command', expect.stringContaining('$PROFILE')],
      expect.objectContaining({ timeout: expect.any(Number) })
    )
  })

  it.each([
    ['nothing', ''],
    ['a warning', 'WARNING: old'],
    ['a warning and the path', `WARNING ${printed(path.join(root, 'profile.ps1')).stdout}`],
    ['a path that is not whole', printed('profile.ps1').stdout],
    ['a file that is no profile', printed(path.join(root, 'hosts')).stdout],
  ])('should not write to what it prints where that is %s', async (_what, stdout) => {
    runProgram.mockResolvedValue({ stdout })
    await expect(run('completion install powershell', '-y')).rejects.toThrow('name the file with --profile <file>')
  })

  it('should be what Windows PowerShell says it is where there is no PowerShell 7', async () => {
    runProgram.mockImplementation((program: string) => {
      if (program === 'pwsh') {
        throw new ProgramNotFoundError('no pwsh')
      }
      return printed(`${profile}.ps1`)
    })
    await run('completion install powershell', '-y')
    expect(runProgram).toHaveBeenLastCalledWith('powershell', expect.anything(), expect.anything())
    expect(fs.readFileSync(`${profile}.ps1`, 'utf8')).toBe(BLOCK)
  })

  it('should fail when PowerShell 7 does', async () => {
    runProgram.mockRejectedValue(new Error('broken'))
    await expect(run('completion uninstall powershell', '-y')).rejects.toThrow('broken')
    expect(runProgram).toHaveBeenCalledOnce()
  })
})
