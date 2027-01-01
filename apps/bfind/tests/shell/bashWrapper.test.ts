import { BASH_WRAPPER } from '../../src/shell/bashWrapper'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { forgetVariables } from '../helpers/forgetVariables'
import fs from 'fs-extra'
import { it } from 'vitest'
import { makeTempDir } from '../helpers/makeTempDir'
import { runInBash } from '../helpers/runInBash'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { emptyWhenFree } from '../helpers/emptyWhenFree'

/** In place of bfind: notes what it is run with, writes the line, if any, to the file, and ends as it is told. */
const FAKE_BFIND = `#!/usr/bin/env bash
{ printf '%s\\n' "$BFIND_SHELL" "$([[ -f $BFIND_COMMAND_FILE && ! -s $BFIND_COMMAND_FILE ]] && echo empty)"
  printf '<%s>' "$@"; } > "$ROOT/seen"
[[ -z $LINE ]] || printf '%s' "$LINE" > "$BFIND_COMMAND_FILE"
[[ -z $INTERRUPTED ]] || kill -INT $PPID $$
cat
echo to stderr >&2
exit "$CODE"
`

forgetVariables()

// Each test starts bash and what it runs, and the first waits for the helper that ends their tree: seconds when busy
describe('BASH_WRAPPER', { timeout: 30_000 }, () => {
  const root = makeTempDir('bashWrapper', { 'bin/bfind': FAKE_BFIND, 'wrapper.sh': BASH_WRAPPER })
  fs.chmodSync(`${root}/bin/bfind`, 0o755)
  beforeEach(() => {
    return emptyWhenFree(`${root}/temp`)
  })
  afterAll(() => {
    return removeWhenFree(root)
  })

  /** Runs the code in a bash that has the wrapper, and a history of each line of the code. */
  async function run(code: string, env: Record<string, string> = {}) {
    fs.writeFileSync(`${root}/history`, '')
    const shown = await runInBash(
      `cd "$ROOT"; PATH="$PWD/bin:$PATH"; source ./wrapper.sh
      set -o history
      ${code}`,
      [],
      {
        ROOT: root,
        TMPDIR: `${root}/temp`,
        HISTFILE: `${root}/history`,
        LINE: '',
        INTERRUPTED: '',
        CODE: '0',
        ...env,
      }
    )
    return shown.split('\n')
  }
  // Without the line of its own, the last
  const PRINT_HISTORY = `\nHISTTIMEFORMAT= history | sed -e 's/^ *[0-9]* *//' -e '$d'`
  const TYPED = 'bfind < /dev/null'

  it('should run bfind with the arguments as given, its shell, and an empty file, which is deleted', async () => {
    await run(`bfind 'a  b' '' '$x' "it's" -e .txt < /dev/null`)
    expect(fs.readFileSync(`${root}/seen`, 'utf8')).toBe(`bash\nempty\n<a  b><><$x><it's><-e><.txt>`)
    expect(fs.readdirSync(`${root}/temp`)).toEqual([])
  })

  it('should add the line to the history as it is, after the command that was typed', async () => {
    const line = `bfind -f '$(echo run)' 'it'\\''s!!' '\`a\`'`
    expect(await run(`${TYPED}${PRINT_HISTORY}`, { LINE: line })).toEqual([TYPED, line])
    expect(fs.readdirSync(`${root}/temp`)).toEqual([])
  })

  it('should add nothing without a line, nor where the history is off', async () => {
    expect(await run(`${TYPED}${PRINT_HISTORY}`)).toEqual([TYPED])
    expect(await run(`set +o history\n${TYPED}${PRINT_HISTORY}; echo end`, { LINE: 'bfind -A' })).toEqual(['end'])
  })

  it('should not read the history file again when nothing is in the history yet', async () => {
    const env = { LINE: 'bfind -A', HISTIGNORE: '*' }
    expect(await run(`echo old > "$HISTFILE"; ${TYPED}; history`, env)).toEqual([''])
  })

  it('should add the line also where the name of the history file cannot be changed', async () => {
    const shown = await run(`readonly HISTFILE\n${TYPED}${PRINT_HISTORY}`, { LINE: 'bfind -A' })
    expect(shown).toEqual(['readonly HISTFILE', TYPED, 'bfind -A'])
  })

  it('should end with the exit code of bfind, also where a failure ends the shell', async () => {
    const env = { LINE: 'bfind -A', CODE: '3' }
    expect(await run(`set +e\n${TYPED}\necho "code $?"`, env)).toEqual(['code 3'])
    await expect(run('bfind < /dev/null', env)).rejects.toMatchObject({ exitCode: 3 })
    expect(fs.readdirSync(`${root}/temp`)).toEqual([])
  })

  it('should delete the file, go on and keep the trap of the shell when it is interrupted with bfind', async () => {
    const env = { LINE: 'bfind -A', INTERRUPTED: '1' }
    const interrupted = `set +e\n${TYPED}\necho "code $?"; trap -p INT`
    expect(await run(interrupted, env)).toEqual(['code 130'])
    expect(await run(`trap 'echo mine' INT; ${interrupted}`, env)).toEqual([
      'code 130',
      `trap -- 'echo mine' SIGINT`,
    ])
    expect(fs.readdirSync(`${root}/temp`)).toEqual([])
  })

  it('should hand on stdin, stdout and stderr', async () => {
    expect(await run(`printf 'a\\nb\\n' | bfind 2> /dev/null | sed 's/^/out: /'`)).toEqual(['out: a', 'out: b'])
    expect(await run(`bfind 2>&1 > /dev/null < /dev/null | sed 's/^/err: /'`)).toEqual(['err: to stderr'])
  })

  it('should leave nothing of its own in the shell', async () => {
    expect(
      await run('bfind < /dev/null; echo "[$BFIND_SHELL$BFIND_COMMAND_FILE$file$line$status$trapped]"')
    ).toEqual(['[]'])
  })

  it('should run bfind all the same when no temp file can be made', async () => {
    await run('bfind x < /dev/null 2> /dev/null', { TMPDIR: `${root}/none` })
    expect(fs.readFileSync(`${root}/seen`, 'utf8')).toBe('\n\n<x>')
  })
})
