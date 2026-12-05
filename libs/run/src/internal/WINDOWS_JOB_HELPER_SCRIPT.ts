/**
 * The PowerShell script of the job helper: it writes `ready 1`, or `ready 0` where Ctrl+C is not taken, or `failed`
 * where Add-Type is not allowed, to the file that BEMOJE_RUN_JOB_HELPER_STATUS names, then keeps a Windows job object
 * for each child it is told of, by lines on its stdin, until this process ends:
 *
 * - `add <pid> <startedAtMs> <1|0>`: a job with the child, and every living process whose chain of living parents
 *   leads to it (started before it was added); `1`: the job ends its processes when the helper ends (kill on close).
 *   A process created before `startedAtMs` is not the child: its id was taken again.
 * - `end <pid>`: ends every process of the job, whatever its parent ids say.
 * - `release <pid>`: closes the job without ending what is in it.
 * - `ask <pid> <startedAtMs>`: a real Ctrl+C to the console of the child. One it cannot attach to is ended with the
 *   exit code of Ctrl+C. Never Ctrl+Break: ignoring Ctrl+C does not cover it, and it would end the helper.
 *
 * Whether Ctrl+C is taken it finds once, by a Ctrl+C to its own hidden console: where an ancestor turned it off (Git
 * Bash does), no child takes it either.
 */
const WINDOWS_JOB_HELPER_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
# Whole and closed once it is there
function Write-Status([string] $value) {
  $part = "$env:BEMOJE_RUN_JOB_HELPER_STATUS.part"
  Set-Content -LiteralPath $part -Value $value
  Move-Item -LiteralPath $part -Destination $env:BEMOJE_RUN_JOB_HELPER_STATUS -Force
}
try {
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading;
public static class RunJobs {
  [DllImport("kernel32.dll")] static extern IntPtr CreateJobObject(IntPtr attributes, string name);
  [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr job, int infoClass, ref ExtendedLimits info, int size);
  [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
  [DllImport("kernel32.dll")] static extern bool TerminateJobObject(IntPtr job, uint exitCode);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, int pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
  [DllImport("kernel32.dll")] static extern bool GetProcessTimes(IntPtr process, out long created, out long exited, out long kernel, out long user);
  [DllImport("kernel32.dll")] static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint pid);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32FirstW(IntPtr snapshot, ref Entry entry);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32NextW(IntPtr snapshot, ref Entry entry);
  [DllImport("kernel32.dll")] static extern bool TerminateProcess(IntPtr process, uint exitCode);
  [DllImport("kernel32.dll")] static extern bool FreeConsole();
  [DllImport("kernel32.dll")] static extern bool AttachConsole(int pid);
  [DllImport("kernel32.dll")] static extern bool GenerateConsoleCtrlEvent(uint ctrlEvent, uint group);
  [DllImport("kernel32.dll")] static extern bool SetConsoleCtrlHandler(CtrlHandler handler, bool add);
  [DllImport("kernel32.dll")] static extern bool SetConsoleCtrlHandler(IntPtr handler, bool add);
  delegate bool CtrlHandler(uint ctrlEvent);

  [StructLayout(LayoutKind.Sequential)] struct BasicLimits { public long a; public long b; public uint Flags; public UIntPtr c; public UIntPtr d; public uint e; public UIntPtr f; public uint g; public uint h; }
  [StructLayout(LayoutKind.Sequential)] struct IoCounters { public ulong a, b, c, d, e, f; }
  [StructLayout(LayoutKind.Sequential)] struct ExtendedLimits { public BasicLimits Basic; public IoCounters Io; public UIntPtr a; public UIntPtr b; public UIntPtr c; public UIntPtr d; }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Entry { public uint Size; public uint a; public uint Pid; public IntPtr b; public uint c; public uint d; public uint ParentPid; public int e; public uint f; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string Exe; }

  const uint KillOnJobClose = 0x2000;
  // Set quota, terminate, query limited information
  const uint Access = 0x0100 | 0x0001 | 0x1000;
  const long FileTimeOf1970 = 116444736000000000;
  const uint ExitCodeOfCtrlC = 0xC000013A;
  static readonly Dictionary<int, IntPtr> jobs = new Dictionary<int, IntPtr>();
  static readonly ManualResetEvent ctrlCCame = new ManualResetEvent(false);
  static readonly CtrlHandler onCtrlC = delegate(uint ctrlEvent) { ctrlCCame.Set(); return true; };
  static int selfTestStartedAt;

  static void LimitKillOnClose(IntPtr job, bool kill) {
    var info = new ExtendedLimits();
    info.Basic.Flags = kill ? KillOnJobClose : 0;
    SetInformationJobObject(job, 9, ref info, Marshal.SizeOf(typeof(ExtendedLimits)));
  }

  static long CreatedAt(IntPtr process) {
    long created, exited, kernel, user;
    GetProcessTimes(process, out created, out exited, out kernel, out user);
    return created;
  }

  static List<Entry> ReadProcessTable() {
    var entries = new List<Entry>();
    IntPtr snapshot = CreateToolhelp32Snapshot(2, 0);
    var entry = new Entry();
    entry.Size = (uint)Marshal.SizeOf(typeof(Entry));
    for (bool more = Process32FirstW(snapshot, ref entry); more; more = Process32NextW(snapshot, ref entry)) entries.Add(entry);
    CloseHandle(snapshot);
    return entries;
  }

  public static void Add(int pid, long startedAtMs, bool endsWithHelper) {
    IntPtr child = OpenProcess(Access, false, pid);
    if (child == IntPtr.Zero) return;
    long childCreated = CreatedAt(child);
    IntPtr job = CreateJobObject(IntPtr.Zero, null);
    LimitKillOnClose(job, endsWithHelper);
    bool isAssigned = childCreated >= startedAtMs * 10000 + FileTimeOf1970 && AssignProcessToJobObject(job, child);
    CloseHandle(child);
    if (!isAssigned) { CloseHandle(job); return; }
    jobs[pid] = job;
    // A process is taken by the parent id of one that is assigned, and only when it was created after that parent
    var assigned = new Dictionary<int, long>();
    assigned[pid] = childCreated;
    var table = ReadProcessTable();
    for (bool found = true; found; ) {
      found = false;
      foreach (var entry in table) {
        int id = (int)entry.Pid, parent = (int)entry.ParentPid;
        if (assigned.ContainsKey(id) || !assigned.ContainsKey(parent)) continue;
        IntPtr process = OpenProcess(Access, false, id);
        if (process == IntPtr.Zero) continue;
        long created = CreatedAt(process);
        if (created >= assigned[parent] && AssignProcessToJobObject(job, process)) { assigned[id] = created; found = true; }
        CloseHandle(process);
      }
    }
  }

  public static void End(int pid) {
    IntPtr job;
    if (!jobs.TryGetValue(pid, out job)) return;
    jobs.Remove(pid);
    TerminateJobObject(job, 1);
    CloseHandle(job);
  }

  public static void Release(int pid) {
    IntPtr job;
    if (!jobs.TryGetValue(pid, out job)) return;
    jobs.Remove(pid);
    LimitKillOnClose(job, false);
    CloseHandle(job);
  }

  public static void Ask(int pid, long startedAtMs) {
    IntPtr child = OpenProcess(Access, false, pid);
    if (child == IntPtr.Zero) return;
    if (CreatedAt(child) >= startedAtMs * 10000 + FileTimeOf1970) {
      FreeConsole();
      if (!(AttachConsole(pid) && GenerateConsoleCtrlEvent(0, 0))) TerminateProcess(child, ExitCodeOfCtrlC);
      FreeConsole();
    }
    CloseHandle(child);
  }

  // Before the first FreeConsole: its own console, which only it is in
  public static void StartSelfTestOfCtrlC() {
    selfTestStartedAt = Environment.TickCount;
    SetConsoleCtrlHandler(onCtrlC, true);
    GenerateConsoleCtrlEvent(0, 0);
  }

  public static bool IsCtrlCTaken(int atMostMs) {
    bool taken = ctrlCCame.WaitOne(Math.Max(0, atMostMs - (Environment.TickCount - selfTestStartedAt)));
    // Ignored first: a Ctrl+C sent to the console of a child reaches the helper too
    SetConsoleCtrlHandler(IntPtr.Zero, true);
    SetConsoleCtrlHandler(onCtrlC, false);
    return taken;
  }

  // Every call compiled before the first child: a child is added in a race with what it starts
  public static void WarmUp(int ownPid) {
    IntPtr job = CreateJobObject(IntPtr.Zero, null);
    LimitKillOnClose(job, false);
    CloseHandle(job);
    IntPtr self = OpenProcess(Access, false, ownPid);
    CreatedAt(self);
    CloseHandle(self);
    ReadProcessTable();
  }
}
'@
} catch {
  Write-Status failed
  exit 1
}
function Invoke-Line([string] $line) {
  $word = $line.Split(' ')
  try {
    switch ($word[0]) {
      'add' { [RunJobs]::Add([int]$word[1], [long]$word[2], $word[3] -eq '1') }
      'end' { [RunJobs]::End([int]$word[1]) }
      'release' { [RunJobs]::Release([int]$word[1]) }
      'ask' { [RunJobs]::Ask([int]$word[1], [long]$word[2]) }
    }
  } catch {}
}
[RunJobs]::StartSelfTestOfCtrlC()
[RunJobs]::WarmUp($PID)
Invoke-Line 'add 0 0 0'
Invoke-Line 'end 0'
Invoke-Line 'release 0'
Invoke-Line 'ask 0 0'
Write-Status "ready $([int][RunJobs]::IsCtrlCTaken(300))"
while ($null -ne ($line = [Console]::In.ReadLine())) {
  Invoke-Line $line
}
`

export default WINDOWS_JOB_HELPER_SCRIPT
