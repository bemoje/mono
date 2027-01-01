import type { CompletionSetup } from './CompletionSetup'

// Each word is handed over in hex: PowerShell drops an empty word, changes a
// quote on the way to a program, and a script or a batch file in front of the
// program reads words again. A candidate comes back percent-encoded, in ASCII,
// which any code page reads
const SCRIPT = String.raw`Register-ArgumentCompleter -Native -CommandName __NAMES__ -ScriptBlock {
  param($wordToComplete, $commandAst, $cursorPosition)
  # The program, also where a function of that name stands in front of it
  $program = Get-Command __PROGRAM__ -CommandType ExternalScript, Application -ErrorAction Ignore |
    Select-Object -First 1
  if (-not $program) { return }
  $words = @()
  $current = ''
  # a,b is two words
  $elements = $commandAst.CommandElements | Select-Object -Skip 1 | ForEach-Object {
    if ($_ -is [System.Management.Automation.Language.ArrayLiteralAst]) { $_.Elements } else { $_ }
  }
  foreach ($element in $elements) {
    if ($element.Extent.StartOffset -ge $cursorPosition) { break }
    $word = if ($element -is [System.Management.Automation.Language.StringConstantExpressionAst]) { $element.Value }
    else { $element.Extent.Text }
    if ($element.Extent.EndOffset -ge $cursorPosition) { $current = $word } else { $words += $word }
  }
  # an array also for one word: a string is splatted letter by letter
  $encoded = @(@($words) + $current | ForEach-Object {
    'x' + [System.BitConverter]::ToString([System.Text.Encoding]::UTF8.GetBytes($_)).Replace('-', '')
  })
  $exitCode = $global:LASTEXITCODE
  $lines = try { & $program completion candidates --at-tab powershell @encoded 2>$null } catch { }
  $global:LASTEXITCODE = $exitCode
  foreach ($line in $lines) {
    $text, $tooltip = $line -split [char]9 | ForEach-Object { [System.Uri]::UnescapeDataString($_) }
    if (-not $text) { continue }
    # What is not plain goes in single quotes, where nothing is code
    $quoted = if ($text -match '^(--[a-z][a-z0-9-]*|[./]*[a-z_][a-z0-9_./\\-]*)\z') { $text }
    else { "'" + [System.Management.Automation.Language.CodeGeneration]::EscapeSingleQuotedStringContent($text) + "'" }
    $type = if ($text.StartsWith('-')) { 'ParameterName' } else { 'ParameterValue' }
    if (-not $tooltip) { $tooltip = $text }
    [System.Management.Automation.CompletionResult]::new($quoted, $text, $type, $tooltip)
  }
}`

/** Completion in PowerShell 7 and Windows PowerShell 5.1. */
export const POWERSHELL_COMPLETION: Readonly<CompletionSetup> = {
  title: 'PowerShell',
  profile: '$PROFILE',
  profileLine: (name) => {
    return `if (Get-Command ${name} -ErrorAction SilentlyContinue) { ${name} completion powershell | Out-String | Invoke-Expression }`
  },
  script: (names) => {
    // a function as the replacement: a $ of a name stays
    return SCRIPT.replace('__NAMES__', () => {
      return names.map(quote).join(', ')
    }).replace('__PROGRAM__', () => {
      return quote(names[0])
    })
  },
  wordsOf: (handed) => {
    return handed.map((word) => {
      return Buffer.from(word.slice(1), 'hex').toString('utf8')
    })
  },
}

function quote(name: string): string {
  return `'${name.replaceAll("'", "''")}'`
}
