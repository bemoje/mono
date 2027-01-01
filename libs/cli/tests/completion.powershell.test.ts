import { AWKWARD_CHOICES } from './helpers/completionApp'
import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeProgramDir } from './helpers/makeProgramDir'
import { runProgram } from '@bemoje/run/runProgram'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const LINES = [
  'app ',
  'app dep',
  'app deploy --',
  'app deploy --no',
  'app deploy --value ',
  'app deploy --value=',
  'app deploy --mode ',
  "app deploy --mode '",
  'app deploy -m f',
  'app deploy --value a,b --mo',
  'app deploy --value $(echo ran) --mo',
  'app destroy ',
] as const

type Match = { text: string; list: string; tooltip: string; type: string }

// Completes each line, and reads each value back as PowerShell does on enter:
// here, and only here, is a candidate run as code
function testScript(root: string): string {
  return `$env:PATH = '${root}/bin' + [IO.Path]::PathSeparator + $env:PATH
Set-Location '${root}'
app completion print powershell | Out-String | Invoke-Expression
$global:LASTEXITCODE = 7
$found = @{}
foreach ($line in (Get-Content -Raw lines.json | ConvertFrom-Json)) {
  $found[$line] = @((TabExpansion2 $line $line.Length).CompletionMatches | ForEach-Object {
    @{ text = $_.CompletionText; list = $_.ListItemText; tooltip = $_.ToolTip; type = "$($_.ResultType)" }
  })
}
$read = @($found['app deploy --value '] | ForEach-Object { Invoke-Expression ('Write-Output ' + $_.text) })
$result = @{ found = $found; read = $read; exitCode = $global:LASTEXITCODE }
[IO.File]::WriteAllText('${root}/result.json', (ConvertTo-Json $result -Depth 5))
`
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

// PowerShell 7 and Windows PowerShell 5.1
for (const shell of ['pwsh', 'powershell']) {
  describe.skipIf(!isInstalled(shell))(
    `completion in ${shell} (skipped where it is not installed)`,
    { timeout: 120_000 },
    () => {
      const root = makeProgramDir('app', upath.join(import.meta.dirname, 'helpers/completionApp.ts'))
      let result: { found: Record<(typeof LINES)[number], Match[]>; read: string[]; exitCode: number }

      beforeAll(async () => {
        fs.writeFileSync(`${root}/lines.json`, JSON.stringify(LINES))
        fs.writeFileSync(`${root}/test.ps1`, testScript(root))
        const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', `${root}/test.ps1`]
        // without a directory for it, PowerShell writes its cache where it runs
        const env = { HOME: root, USERPROFILE: root, APPDATA: root, LOCALAPPDATA: root }
        await runProgram(shell, args, { cwd: root, env })
        result = JSON.parse(fs.readFileSync(`${root}/result.json`, 'utf8'))
      }, 120_000)

      afterAll(() => {
        return removeWhenFree(root)
      })

      const textsOf = (line: (typeof LINES)[number]) => {
        return result.found[line].map(({ text }) => {
          return text
        })
      }

      it('should complete subcommands, flags and values, with what they are as the tooltip', () => {
        expect(textsOf('app ')).toEqual(['completion', 'deploy', 'destroy'])
        expect(textsOf('app dep')).toEqual(['deploy'])
        expect(result.found['app '][1]).toEqual({
          text: 'deploy',
          list: 'deploy      Deploy it.',
          tooltip: 'Deploy it.',
          type: 'ParameterValue',
        })
        expect(textsOf('app deploy --no')).toEqual(['--no-color'])
        expect(result.found['app deploy --mode '][0].list).toBe('fast  How.')
        expect(result.found['app deploy --no'][0].type).toBe('ParameterName')
        expect(textsOf('app deploy --mode ')).toEqual(['fast', 'safe'])
        expect(textsOf("app deploy --mode '")).toEqual(['fast', 'safe'])
        expect(textsOf('app deploy -m f')).toEqual(['fast'])
      })

      // Windows PowerShell asks no completer for -- alone
      it.runIf(shell === 'pwsh')('should list the flags for --', () => {
        expect(textsOf('app deploy --')).toEqual(['--color', '--help', '--mode', '--value'])
      })

      it('should put each choice on the line in quotes that keep it from being read as code', () => {
        expect(textsOf('app deploy --value ')).toHaveLength(AWKWARD_CHOICES.length)
        expect(result.read).toEqual([...AWKWARD_CHOICES])
        expect(textsOf('app deploy --value=')[0]).toBe("'--value=two words'")
      })

      it('should show no control character of a candidate to the terminal', () => {
        const { text, list, tooltip } = result.found['app deploy --value '].at(-1)!
        expect(text).toBe("'\u001B[31mred'")
        expect([list, tooltip]).toEqual(['?[31mred', '?[31mred'])
      })

      it('should hand the words to the app as data, also what reads as code or as a list', () => {
        expect(textsOf('app deploy --value a,b --mo')).toEqual(['--mode'])
        expect(textsOf('app deploy --value $(echo ran) --mo')).toEqual(['--mode'])
      })

      it('should leave the exit code of the last program as it is', () => {
        expect(result.exitCode).toBe(7)
      })

      it('should leave PowerShell to complete the files when there is no candidate', () => {
        expect(textsOf('app destroy ').join()).toContain('lines.json')
      })
    }
  )
}
