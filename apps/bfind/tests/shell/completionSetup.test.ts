import { BASH_WRAPPER } from '../../src/shell/bashWrapper'
import { POWERSHELL_WRAPPER } from '../../src/shell/powershellWrapper'
import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import { afterAll } from 'vitest'
import { cli } from '../../src/cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { makeTempDir } from '../helpers/makeTempDir'
import { runInBash } from '../helpers/runInBash'
import { runProgram } from '@bemoje/run/runProgram'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { toError } from '@bemoje/fn/toError'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

await vi.hoisted(async () => {
  await (await import('../helpers/useTempAppData')).useTempAppData()
})

// In place of bfind: notes what it is run with, and gives one candidate
const FAKE_BFIND = `#!/usr/bin/env bash
printf '<%s>' "$@" > "$ROOT/seen"
printf 'index\\tBuild%%20it.\\n'
`

const FAKE_BFIND_PS1 = `Set-Content -LiteralPath "$env:ROOT/seen" -Value ($args -join ' ')
"index\`tBuild%20it."
`

// what `bfind shell` prints, which the line of the profile loads
const setups = {
  powershell: `${POWERSHELL_WRAPPER}\n${cli.plugins.completion.script('powershell')}`,
  bash: `${BASH_WRAPPER}\n${cli.plugins.completion.script('bash')}`,
}

function isInstalled(shell: string): boolean {
  try {
    runProgramSync(shell, ['-NoProfile', '-NonInteractive', '-Command', 'exit 0'])
    return true
  } catch (error) {
    if (error instanceof ProgramNotFoundError) {
      return false
    }
    throw toError(error)
  }
}

// bash and PowerShell take seconds when the machine is busy
describe('what bfind shell prints', { timeout: 120_000 }, () => {
  const root = makeTempDir('completion', {
    'bin/bfind': FAKE_BFIND,
    'bin/bfind.ps1': FAKE_BFIND_PS1,
    'setup.sh': setups.bash,
    'setup.ps1': setups.powershell,
  })
  fs.chmodSync(`${root}/bin/bfind`, 0o755)
  afterAll(() => {
    return removeWhenFree(root)
  })

  it('should complete bfind in bash, where the wrapper stands in front of the program, also loaded twice', async () => {
    const shown = await runInBash(
      `cd "$ROOT"; PATH="$PWD/bin:$PATH"; source ./setup.sh; source ./setup.sh
      COMP_LINE='bfind ind'; COMP_WORDS=(bfind ind); COMP_CWORD=1; _bfind_completion bfind ind
      echo "$(type -t bfind) \${COMPREPLY[*]}"`,
      [],
      { ROOT: root, HOME: root }
    )
    expect(shown).toBe('function index')
    expect(fs.readFileSync(`${root}/seen`, 'utf8')).toBe('<completion><candidates><--at-tab><bash><--><ind>')
  })

  // PowerShell 7 and Windows PowerShell 5.1
  for (const shell of ['pwsh', 'powershell']) {
    it.skipIf(!isInstalled(shell))(
      `should complete bfind in ${shell}, where the wrapper stands in front of it, also loaded twice (skipped without it)`,
      async () => {
        const script = `$env:PATH = '${root}/bin' + [IO.Path]::PathSeparator + $env:PATH
1..2 | ForEach-Object { Get-Content -Raw '${root}/setup.ps1' | Invoke-Expression }
$match = (TabExpansion2 'bfind ind' 9).CompletionMatches[0]
"$((Get-Command bfind).CommandType) $($match.CompletionText) $($match.ToolTip)"
`
        fs.writeFileSync(`${root}/test.ps1`, script)
        const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', `${root}/test.ps1`]
        // without a directory for it, PowerShell writes its cache where it runs
        const env = { ROOT: root, HOME: root, USERPROFILE: root, APPDATA: root, LOCALAPPDATA: root }
        const { stdout } = await runProgram(shell, args, { cwd: root, env })
        expect(stdout).toBe('Function index Build it.')
        // the words, ind, in hex
        expect(fs.readFileSync(`${root}/seen`, 'utf8').trim()).toMatch(
          // the width is that of the terminal the test runs in
          /^completion candidates --at-tab powershell --menu-width \d+ x696E64$/
        )
      }
    )
  }

  it('should be ASCII, which a terminal of any code page hands on to PowerShell as it is', () => {
    expect(setups.powershell).toMatch(/^[\n -~]+$/)
  })
})
