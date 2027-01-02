import type { CompletionSetup } from './CompletionSetup'
import { findPowerShellProfile } from './findPowerShellProfile'

// Each item of argv is handed over in hex. PowerShell drops an empty item and
// changes a quote on the way to a program, and a script or a batch file in
// front of the program parses the items again. A candidate comes back
// percent-encoded, in ASCII, which any code page reads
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
  # --menu-width asks for a third field, what a menu shows, cut to the terminal
  $width = [int]$Host.UI.RawUI.WindowSize.Width
  $lines = try { & $program completion candidates --at-tab powershell --menu-width $width @encoded 2>$null } catch { }
  $global:LASTEXITCODE = $exitCode
  foreach ($line in $lines) {
    $text, $tooltip, $shown = $line -split [char]9 | ForEach-Object { [System.Uri]::UnescapeDataString($_) }
    if (-not $text) { continue }
    # What is not plain goes in single quotes, where nothing is code
    $quoted = if ($text -match '^(--[a-z][a-z0-9-]*|[./]*[a-z_][a-z0-9_./\\-]*)\z') { $text }
    else { "'" + [System.Management.Automation.Language.CodeGeneration]::EscapeSingleQuotedStringContent($text) + "'" }
    $type = if ($text.StartsWith('-')) { 'ParameterName' } else { 'ParameterValue' }
    if (-not $shown) { $shown = $text }
    # What the terminal shows has no escape sequence of its own
    $shown = $shown -replace '\p{C}', '?'
    if (-not $tooltip) { $tooltip = $text }
    [System.Management.Automation.CompletionResult]::new($quoted, $shown, $type, ($tooltip -replace '\p{C}', '?'))
  }
}`

// PowerShell reads such a name as one plain word, also without quotes
const PLAIN_NAME = /^\w[\w.-]*$/

// PowerShell takes a curly quote for a straight one
const SPANS = new RegExp(
  [
    '`[^]',
    String.raw`@['\u2018-\u201B][ \t]*(?=[\r\n])[^]*?[\r\n]['\u2018-\u201B]@`,
    String.raw`@["\u201C-\u201E][ \t]*(?=[\r\n])[^]*?[\r\n]["\u201C-\u201E]@`,
    '<#[^]*?#>',
    String.raw`(?<![^\s;|&(){}])#.*`,
    String.raw`['\u2018-\u201B][^'\u2018-\u201B]*['\u2018-\u201B]`,
    '["\\u201C-\\u201E](?:`[^]|[^`"\\u201C-\\u201E])*["\\u201C-\\u201E]',
  ].join('|'),
  'g'
)

/** What Tab completion does in PowerShell 7 and in Windows PowerShell 5.1. */
export const POWERSHELL_COMPLETION: Readonly<CompletionSetup> = {
  title: 'PowerShell',
  profile: '$PROFILE',
  findProfile: findPowerShellProfile,
  profileLines: (name, command) => {
    const program = PLAIN_NAME.test(name) ? name : asExpression(name)
    const call = program === name ? name : `& ${program}`
    const bare = `${call} ${command} | Out-String | Invoke-Expression`
    return [`if (Get-Command ${program} -ErrorAction SilentlyContinue) { ${bare} }`, bare]
  },
  spans: SPANS,
  // a line that ends in { is whole, as an empty block is no error
  unfinished: /(?:`|(?:[|,(=+]|&&)[ \t]*)$/,
  loadCommand: (filepath) => {
    return `. ${filepath === undefined ? '$PROFILE' : quote(filepath)}`
  },
  script: (names) => {
    const parts: Readonly<Record<string, string>> = {
      __NAMES__: names.map(asExpression).join(', '),
      __PROGRAM__: asExpression(names[0]),
    }
    // all marks are replaced at once, as a name of the app may look like one of
    // them
    return SCRIPT.replaceAll(/__[A-Z]+__/g, (part) => {
      return parts[part]
    })
  },
  argvOf: (handed) => {
    return handed.map((item) => {
      return Buffer.from(item.slice(1), 'hex').toString('utf8')
    })
  },
}

// PowerShell takes a curly quote for a straight one
function quote(text: string): string {
  return `'${text.replaceAll(/['\u2018-\u201B]/g, '$&$&')}'`
}

// The name is written in ASCII. A code page of a terminal, or of Windows
// PowerShell as it reads a profile, can turn another letter into a quote
function asExpression(name: string): string {
  return /^[ -~]*$/.test(name)
    ? quote(name)
    : `([System.Uri]::UnescapeDataString(${quote(encodeURIComponent(name))}))`
}
