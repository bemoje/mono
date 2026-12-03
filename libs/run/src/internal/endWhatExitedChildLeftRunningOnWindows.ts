import { execa } from 'execa'

/** The FILETIME (100 ns since 1601) of 1970: Date.now() as a FILETIME is this plus 10,000 per millisecond. */
const FILETIME_OF_1970 = 116_444_736_000_000_000n

/**
 * Ends, on Windows, what a child that is gone left running, and resolves with the ids of the processes it ended. Once
 * the child has exited, taskkill no longer finds its tree, so execa's tree kill does not either. Windows keeps a
 * process's parent id after that parent is gone, so the process table is read for the processes whose parent id is
 * the child's and that were created while the child lived, then their descendants.
 *
 * It never takes an unrelated process for one of those:
 * - A process id is reserved while a handle to the process is open, and node holds the child's until it has told that
 *   the child exited, when `untilMs` is taken. So a process created in the window with that parent id was created by
 *   the child, not by an earlier or a later process that had its id. `fromMs` is taken after the child was started.
 * - A descendant is taken by the parent id of a process that is opened and checked first, so that parent held its id
 *   from its creation until now.
 * - Each process is opened first (its id is reserved from then on), its creation time is compared with the one read
 *   from the table, and it is ended through that handle.
 *
 * It is not fast: PowerShell reads the table, 0.6 s warm and up to 5 s cold on the machine it was measured on. It
 * runs only when a tree is ended whose child has exited already. It is best effort: a failure ends nothing, and it
 * never rejects.
 *
 * @param fromMs - Date.now() after the child was started.
 * @param untilMs - Date.now() when node told that the child exited.
 */
export default async function endWhatExitedChildLeftRunningOnWindows(
  childPid: number,
  fromMs: number,
  untilMs: number
): Promise<number[]> {
  const toFileTime = (ms: number) => String(BigInt(ms) * 10_000n + FILETIME_OF_1970)
  const script = [
    `$from = [long]${toFileTime(fromMs)}`,
    `$until = [long]${toFileTime(untilMs)}`,
    `$all = @(Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,CreationDate | ForEach-Object {`,
    `  [pscustomobject]@{ Id = [int]$_.ProcessId; Parent = [int]$_.ParentProcessId; Created = $_.CreationDate.ToFileTimeUtc() } })`,
    `$queue = [System.Collections.Queue]::new()`,
    `$all | Where-Object { $_.Parent -eq ${childPid} -and $_.Created -ge $from -and $_.Created -le $until } | ForEach-Object { $queue.Enqueue($_) }`,
    `$seen = @{}`,
    `$opened = @()`,
    `while ($queue.Count -gt 0) {`,
    `  $entry = $queue.Dequeue()`,
    `  if ($seen.ContainsKey($entry.Id)) { continue }`,
    `  $seen[$entry.Id] = $true`,
    `  try {`,
    `    $process = [System.Diagnostics.Process]::GetProcessById($entry.Id)`,
    `    $null = $process.Handle`,
    // The table gives microseconds, the process 100 ns
    `    $started = $process.StartTime.ToFileTimeUtc()`,
    `    if (($started - $started % 10) -ne ($entry.Created - $entry.Created % 10)) { continue }`,
    `  } catch { continue }`,
    `  $opened += $process`,
    `  $all | Where-Object { $_.Parent -eq $entry.Id -and $_.Created -ge $entry.Created } | ForEach-Object { $queue.Enqueue($_) }`,
    `}`,
    `foreach ($process in $opened) { try { $process.Kill(); $process.Id } catch {} }`,
  ].join('\n')
  try {
    const { stdout } = await execa(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { reject: false, stdin: 'ignore', windowsHide: true }
    )
    return String(stdout)
      .split(/\r?\n/)
      .map(Number)
      .filter((pid) => pid > 0)
  } catch {
    return []
  }
}
