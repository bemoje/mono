/**
 * The function of PowerShell 7 and Windows PowerShell 5.1 that runs bfind and adds the command line it is handed to the
 * history.
 */
export const POWERSHELL_WRAPPER = String.raw`function bfind {
  $program = Get-Command bfind -CommandType ExternalScript, Application -ErrorAction Stop | Select-Object -First 1
  $file = (New-TemporaryFile).FullName
  try {
    $env:BFIND_COMMAND_FILE = $file
    $env:BFIND_SHELL = 'powershell'
    if ($MyInvocation.ExpectingInput) { $input | & $program @args } else { & $program @args }
  }
  finally {
    $env:BFIND_COMMAND_FILE = $null
    $env:BFIND_SHELL = $null
    $line = ''
    if ([IO.File]::Exists($file)) {
      $line = [IO.File]::ReadAllText($file)
      [IO.File]::Delete($file)
    }
    # cmd.exe, which runs a batch file, would read these as code
    if ($program.Name -match '\.(cmd|bat)$' -and $line -match '[&|<>^%"]') { $line = '' }
    # Before 7.3 a program is given a double quote only behind a backslash. 5.1 quotes a word with a space and
    # lets its last backslash escape that quote
    $passing = Get-Variable PSNativeCommandArgumentPassing -ValueOnly -ErrorAction Ignore
    if ("$passing" -in '', 'Legacy') {
      $line = [regex]::Replace($line, "'(''|[^'])*'", {
        param($quoted)
        $word = $quoted.Value -replace '(\\*)"', '$1$1\"'
        if ($PSVersionTable.PSVersion.Major -lt 6 -and $word -match '\s') { $word -replace "(\\+)'$", '$1$1''' } else { $word }
      })
    }
    if ($line -and (Get-Module PSReadLine)) { [Microsoft.PowerShell.PSConsoleReadLine]::AddToHistory($line) }
  }
}`
