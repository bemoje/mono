import cp from 'node:child_process'
import path from 'node:path'
import readline from 'node:readline'
import { setTimeout } from 'node:timers/promises'

// Windows PowerShell compiles the holder first
const START_MS = 120_000
// Each round kills anew what is left. What is ending gets this long to be gone; what still runs then is named
const END_MS = 30_000
// Above the end, so the holder names what is left before its silence is named
const ANSWER_MS = 60_000

export type WindowsTreeHolder = {
  /** Takes in a child of this process and what it has started. What these start from then on is in the job by birth. */
  readonly hold: (pid: number) => void
  /** To be told at once when that child has exited: the system may give its id to another process from then on. */
  readonly noteExit: () => void
  /**
   * Ends all of it, and gives what still runs, or `undefined`. A process that is ending counts as gone: it runs no code
   * of its own, but Windows keeps it until its I/O is over and its memory and handles are freed, seconds on a busy
   * machine. So its exit code tells, not a wait for it.
   */
  readonly end: () => Promise<string | undefined>
}

/**
 * Starts a hidden process that holds a process tree in a job object of Windows. It is ready when this returns, so that
 * little is started before it holds the root. The tree ends with the holder, and the holder with this process.
 */
export async function startWindowsTreeHolder(): Promise<WindowsTreeHolder> {
  const { SystemRoot = 'C:\\Windows' } = process.env
  const holder = cp.spawn(
    path.win32.join(SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(HOLDER_SCRIPT, 'utf16le').toString('base64')],
    { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }
  )
  // Its silence tells: a holder that did not start, or has ended, answers nothing
  holder.on('error', () => {})
  holder.stdin.on('error', () => {})
  const answers = readline.createInterface({ input: holder.stdout })[Symbol.asyncIterator]()
  const readAnswer = async (limitMs: number) => {
    const overdue = new AbortController()
    try {
      return await Promise.race([
        answers.next().then(({ value }) => {
          return value ?? `the holder of its processes ended with exit code ${holder.exitCode}`
        }),
        setTimeout(limitMs, `the holder of its processes did not answer in ${limitMs} ms`, {
          signal: overdue.signal,
        }),
      ])
    } finally {
      overdue.abort()
    }
  }
  const started = await readAnswer(START_MS)
  if (started !== 'ready') {
    holder.kill('SIGKILL')
    throw new Error(`the processes of the browser cannot be held: ${started}`)
  }
  return {
    hold: (pid) => {
      holder.stdin.write(`hold ${pid} ${process.pid}\n`)
    },
    noteExit: () => {
      holder.stdin.write('exited\n')
    },
    end: async () => {
      holder.stdin.write(`end ${END_MS}\n`)
      const answer = await readAnswer(ANSWER_MS)
      // Whatever it answered, the job closes with it, and that ends what is in it
      holder.kill('SIGKILL')
      return answer === 'gone' ? undefined : answer
    },
  }
}

// A process descends from a held one when that one is its parent by id and is the older. An open handle keeps the id of
// a process from being given to another. Times are ticks of 100 ns since 1601, all of the clock of Windows: that of node
// is some milliseconds off
const HOLDER_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
try {
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
public static class Tree {
  [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr CreateJobObject(IntPtr attributes, string name);
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool SetInformationJobObject(IntPtr job, int infoClass, byte[] info, int size);
  [DllImport("kernel32.dll")] static extern bool QueryInformationJobObject(IntPtr job, int infoClass, byte[] info, int size, IntPtr length);
  [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
  [DllImport("kernel32.dll")] static extern bool IsProcessInJob(IntPtr process, IntPtr job, out bool isIn);
  [DllImport("kernel32.dll")] static extern bool TerminateJobObject(IntPtr job, uint exitCode);
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool TerminateProcess(IntPtr process, uint exitCode);
  [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr OpenProcess(uint access, bool inherit, int pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
  [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr handle, uint ms);
  [DllImport("kernel32.dll")] static extern bool GetExitCodeProcess(IntPtr process, out uint exitCode);
  [DllImport("kernel32.dll")] static extern bool GetProcessTimes(IntPtr process, out long created, out long exited, out long kernel, out long user);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageNameW(IntPtr process, uint flags, StringBuilder name, ref int size);
  [DllImport("kernel32.dll")] static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint pid);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32FirstW(IntPtr snapshot, ref Entry entry);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32NextW(IntPtr snapshot, ref Entry entry);
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Entry { public uint Size; public uint a; public uint Pid; public IntPtr b; public uint c; public uint d; public uint ParentPid; public int e; public uint f; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string Exe; }

  class Held {
    public int Pid; public IntPtr Handle; public long Created; public int KillError;
    public bool IsGone { get { return WaitForSingleObject(Handle, 0) == 0; } }
    // The exit code is set when the process starts to end
    public bool IsRunning { get { uint code; return !IsGone && GetExitCodeProcess(Handle, out code) && code == StillActive; } }
  }

  const uint StillActive = 259;
  const uint QueryLimited = 0x1000;
  // Set quota, terminate, synchronize
  const uint FullAccess = 0x0100 | 0x0001 | 0x100000 | QueryLimited;
  const int LimitsSize = 144, FlagsAt = 16, KillOnJobClose = 0x2000;
  const int AccountingSize = 48, ActiveAt = 40, MostPids = 4096;
  const int NoSuchProcess = 87;
  static readonly Dictionary<int, Held> held = new Dictionary<int, Held>();
  static IntPtr job;
  // The root, its parent, and while the id was its own
  static int rootPid, makerPid, rootError;
  static long rootAfter, rootUntil = long.MaxValue;

  public static void Serve() {
    job = CreateJobObject(IntPtr.Zero, null);
    byte[] limits = new byte[LimitsSize];
    BitConverter.GetBytes(KillOnJobClose).CopyTo(limits, FlagsAt);
    if (job == IntPtr.Zero || !SetInformationJobObject(job, 9, limits, LimitsSize)) throw new Win32Exception();
    // Compiled before the first process, which is held in a race with what it starts
    HoldDescendants();
    rootAfter = DateTime.UtcNow.ToFileTimeUtc();
    Console.WriteLine("ready");
    for (string line; (line = Console.ReadLine()) != null; ) {
      string[] word = line.Split(' ');
      if (word[0] == "hold") {
        rootPid = int.Parse(word[1]);
        makerPid = int.Parse(word[2]);
        HoldRoot();
        HoldDescendants();
      } else if (word[0] == "exited") rootUntil = DateTime.UtcNow.ToFileTimeUtc();
      else Console.WriteLine(End(int.Parse(word[1])));
    }
  }

  static void HoldRoot() {
    if (rootPid == 0 || held.ContainsKey(rootPid)) return;
    IntPtr process = OpenProcess(QueryLimited, false, rootPid);
    rootError = process == IntPtr.Zero ? Marshal.GetLastWin32Error() : 0;
    // Another one has the id when its parent is not the one that started the root. One that has exited is not listed
    if (ReadProcessTable().Any(entry => entry.Pid == rootPid && entry.ParentPid == makerPid)) Hold(rootPid, 0, long.MaxValue);
    if (process != IntPtr.Zero) CloseHandle(process);
  }

  // One that cannot be put in the job is ended by its handle
  static bool Hold(int pid, long after, long before) {
    IntPtr process = OpenProcess(FullAccess, false, pid);
    if (process == IntPtr.Zero) process = OpenProcess(QueryLimited, false, pid);
    if (process == IntPtr.Zero) return false;
    long created, exited, kernel, user;
    if (!GetProcessTimes(process, out created, out exited, out kernel, out user) || created < after || created > before) {
      CloseHandle(process);
      return false;
    }
    bool isIn;
    if (!IsProcessInJob(process, job, out isIn) || !isIn) AssignProcessToJobObject(job, process);
    held[pid] = new Held { Pid = pid, Handle = process, Created = created };
    return true;
  }

  // Of a root that was gone before it was held, those created while the id was its own. One created after the table was
  // read has the id of another that was in it
  static void HoldDescendants() {
    long readAt = DateTime.UtcNow.ToFileTimeUtc();
    var table = ReadProcessTable();
    for (bool isFound = true; isFound; ) {
      isFound = false;
      foreach (var entry in table) {
        int pid = (int)entry.Pid, parentPid = (int)entry.ParentPid;
        if (pid == 0 || held.ContainsKey(pid)) continue;
        Held parent;
        if (held.TryGetValue(parentPid, out parent)) isFound |= Hold(pid, parent.Created, readAt);
        else if (parentPid == rootPid && rootPid != 0) isFound |= Hold(pid, rootAfter, Math.Min(readAt, rootUntil));
      }
    }
  }

  static List<Entry> ReadProcessTable() {
    var entries = new List<Entry>();
    IntPtr snapshot = CreateToolhelp32Snapshot(2, 0);
    var entry = new Entry();
    entry.Size = (uint)Marshal.SizeOf(typeof(Entry));
    for (bool isThere = Process32FirstW(snapshot, ref entry); isThere; isThere = Process32NextW(snapshot, ref entry)) entries.Add(entry);
    CloseHandle(snapshot);
    return entries;
  }

  // To wait for each, not only for the root
  static void HoldThoseOfJob() {
    byte[] list = new byte[8 + 8 * MostPids];
    QueryInformationJobObject(job, 3, list, list.Length, IntPtr.Zero);
    for (int i = 0; i < BitConverter.ToInt32(list, 4); i++) {
      int pid = (int)BitConverter.ToInt64(list, 8 + 8 * i);
      if (held.ContainsKey(pid)) continue;
      IntPtr process = OpenProcess(FullAccess, false, pid);
      bool isIn;
      if (process != IntPtr.Zero && IsProcessInJob(process, job, out isIn) && isIn) Hold(pid, 0, long.MaxValue);
      if (process != IntPtr.Zero) CloseHandle(process);
    }
  }

  static int CountRunningOfJob() {
    byte[] accounting = new byte[AccountingSize];
    if (!QueryInformationJobObject(job, 1, accounting, AccountingSize, IntPtr.Zero)) throw new Win32Exception();
    return BitConverter.ToInt32(accounting, ActiveAt);
  }

  static string End(int limitMs) {
    for (int startedAt = Environment.TickCount; ; Thread.Sleep(10)) {
      HoldRoot();
      HoldDescendants();
      HoldThoseOfJob();
      TerminateJobObject(job, 1);
      foreach (var process in held.Values) {
        if (process.IsRunning && !TerminateProcess(process.Handle, 1)) process.KillError = Marshal.GetLastWin32Error();
      }
      // The kernel does not count one that the end of the job has hit, also while it is ending
      int running = CountRunningOfJob();
      bool isRootUnknown = rootError != 0 && rootError != NoSuchProcess && !held.ContainsKey(rootPid);
      if (running == 0 && !isRootUnknown && held.Values.All(process => process.IsGone)) return "gone";
      if (Environment.TickCount - startedAt < limitMs) continue;
      var left = held.Values.Where(process => process.IsRunning).Select(Describe).ToList();
      if (left.Count == 0 && running > 0) left.Add(running + " processes of its job");
      if (isRootUnknown) left.Add("process " + rootPid + " (cannot be opened: " + TextOf(rootError) + ")");
      return left.Count == 0 ? "gone" : "still running " + limitMs + " ms after the first kill: " + string.Join(", ", left);
    }
  }

  static string TextOf(int error) { return "error " + error + ", " + new Win32Exception(error).Message; }

  static string Describe(Held process) {
    var name = new StringBuilder(1024);
    int size = name.Capacity;
    QueryFullProcessImageNameW(process.Handle, 0, name, ref size);
    string said = process.KillError == 0 ? "" : ", its kill: " + TextOf(process.KillError);
    return "process " + process.Pid + " (" + name + said + ")";
  }
}
'@ -ReferencedAssemblies System.Core
[Tree]::Serve()
} catch {
  [Console]::Out.WriteLine(($_.Exception.Message -split '\r?\n')[0])
  exit 1
}
`
