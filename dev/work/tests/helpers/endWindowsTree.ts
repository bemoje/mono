import cp from 'node:child_process'
import path from 'node:path'

// Of the end of one process, in the limit of the whole
const STEP_MS = 10_000

/** A process, and until when its id was its own: the system may give the id to another process after that. */
type TreeRoot = { readonly pid: number; readonly startedAfterMs: number; readonly ownIdUntilMs: number }

/**
 * Ends the process `root` and every process that descends from it, and waits until they are gone. Gives what is wrong,
 * or `undefined` when none is left. Not by taskkill: it ends the children first, so the browser may start one anew that
 * is not on its list, and its exit code is the same 255 for a process that had ended by itself as for one it cannot end.
 */
export async function endWindowsTree(root: TreeRoot, limitMs: number): Promise<string | undefined> {
  const { SystemRoot = 'C:\\Windows' } = process.env
  const script = Buffer.from(endTreeScript(root), 'utf16le').toString('base64')
  const ender = cp.spawn(
    path.win32.join(SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', script],
    { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }
  )
  let said = ''
  ender.stdout.setEncoding('utf8').on('data', (text: string) => {
    said += text
  })
  return await new Promise((resolve) => {
    const limit = setTimeout(() => {
      ender.kill('SIGKILL')
      resolve(`the look for its processes did not end in ${limitMs} ms; it said: ${said}`)
    }, limitMs)
    const settle = (wrong?: string) => {
      clearTimeout(limit)
      resolve(wrong)
    }
    ender.once('error', (error) => {
      settle(error.message)
    })
    // Its exit, not the close of its pipe, which a process that another thread starts meanwhile may hold
    ender.once('exit', (code) => {
      settle(code === 0 ? undefined : `the look for its processes ended with exit code ${code}; it said: ${said}`)
    })
  })
}

// A process descends from a known one when that one is its parent by id and was there when it was created. Each found is
// held open: the system gives the id of a process to no other while one holds it. Times are ticks of UTC
function endTreeScript({ pid, startedAfterMs, ownIdUntilMs }: TreeRoot): string {
  return String.raw`
$ErrorActionPreference = 'Stop'
$stepMs = ${STEP_MS}
$known = @{}
function ConvertFrom-Ms([long] $ms) { $ms * 10000 + 621355968000000000 }
function ConvertFrom-Wmi([string] $at) {
  $style = [Globalization.DateTimeStyles]'AssumeUniversal, AdjustToUniversal'
  $local = [DateTime]::ParseExact($at.Substring(0, 21), 'yyyyMMddHHmmss.ffffff', [Globalization.CultureInfo]::InvariantCulture, $style)
  $local.AddMinutes(-[int]$at.Substring(21)).Ticks
}
function Get-Born($process) { $process.StartTime.ToUniversalTime().Ticks }
# Nothing when it is gone. One that is just ending can be found and not opened
function Open-Process([int] $id) {
  $clock = [Diagnostics.Stopwatch]::StartNew()
  while ($clock.ElapsedMilliseconds -lt $stepMs) {
    try { $process = [Diagnostics.Process]::GetProcessById($id) } catch { return }
    if ($process.Handle) { return $process }
    Start-Sleep -Milliseconds 20
  }
  throw "process $id cannot be opened"
}
function Find-Descendants {
  $at = [DateTime]::UtcNow.Ticks
  $query = [wmisearcher]'select ProcessId, ParentProcessId, CreationDate from Win32_Process where CreationDate is not null'
  $rows = foreach ($row in $query.Get()) {
    @{ Id = [int]$row['ProcessId']; Parent = [int]$row['ParentProcessId']; Born = ConvertFrom-Wmi $row['CreationDate'] }
  }
  do {
    $isFound = $false
    foreach ($row in $rows) {
      $parent = $known[$row.Parent]
      if ($known.ContainsKey($row.Id) -or -not $parent -or $row.Born -lt $parent.Born -or $row.Born -gt $parent.Until) { continue }
      $process = Open-Process $row.Id
      # Another one has the id by now. A row tells microseconds
      if ($process -and [Math]::Abs((Get-Born $process) - $row.Born) -gt 10) { $process = $null }
      $known[$row.Id] = @{ Born = $row.Born; Until = $(if ($process) { [long]::MaxValue } else { $at }); Process = $process }
      $isFound = $true
    }
  } while ($isFound)
}
function Stop-Held($processes) {
  $refusals = @{}
  # The kill of one that has ended by itself is refused too: its exit is what counts
  foreach ($process in $processes) { try { $process.Kill() } catch { $refusals[$process.Id] = $_.Exception.Message } }
  foreach ($process in $processes) {
    if (-not $process.WaitForExit($stepMs)) { throw "process $($process.Id) is not gone $stepMs ms after its kill. $($refusals[$process.Id])" }
  }
}
try {
  $until = ConvertFrom-Ms ${ownIdUntilMs}
  $root = Open-Process ${pid}
  if ($root -and (Get-Born $root) -le $until) {
    $known[${pid}] = @{ Born = Get-Born $root; Until = [long]::MaxValue; Process = $root }
    # While the tree stands. The root goes first, so that it starts no other in place of one that is ended
    Find-Descendants
    Stop-Held @($root)
  } else {
    $known[${pid}] = @{ Born = ConvertFrom-Ms ${startedAfterMs}; Until = $until }
  }
  do {
    $count = $known.Count
    Find-Descendants
    Stop-Held @($known.Values | ForEach-Object { $_.Process } | Where-Object { $_ })
  } while ($known.Count -gt $count)
} catch {
  [Console]::Out.WriteLine($_.Exception.Message)
  exit 1
}
`
}
