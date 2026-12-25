// Whole, as the tasks do: a function and its task share a name (P4)
import * as checkTideFunction from './fixtures/functions/checkTide'
import * as copyCountFunction from './fixtures/functions/copyCount'
import * as countArchiveFunction from './fixtures/functions/countArchive'
import * as fileToArchiveFunction from './fixtures/functions/fileToArchive'
import * as listNotesFunction from './fixtures/functions/listNotes'
import * as sneakyCountFunction from './fixtures/functions/sneakyCount'
import * as surveyRepositoryFunction from './fixtures/functions/surveyRepository'
import type { FilesImportedBy } from '../../../../tools/tasks/filesImportedBy'
import { KEPT_STATE_CHANGE_COUNT } from '../../../../tools/tasks/runRecord'
import { NOTE_ARCHIVE_FOLDER_VARIABLE } from './fixtures/states/noteArchive'
import type { Plan } from '../../../../tools/tasks/plan'
import type { PlannedInvocation } from '../../../../tools/tasks/plan'
import type { RunRecord } from '../../../../tools/tasks/runRecord'
import type { StateChangeLog } from '../../../../tools/tasks/runRecord'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { bindCommandLineArguments } from '../../../../tools/tasks/task'
import { checkUpToDateWithRunRecord } from '../../../../tools/tasks/upToDate'
import { defineTask } from '../../../../tools/tasks/task'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { followRelativeImports } from '../../../../tools/tasks/filesImportedBy'
import fs from 'node:fs'
import { invocationIdOf } from '../../../../tools/tasks/plan'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { plainParser } from '../../../../tools/tasks/parser'
import { planRun } from '../../../../tools/tasks/plan'
import { readRunRecord } from '../../../../tools/tasks/runRecord'
import { refreshNotes } from './fixtures/tasks/refreshNotes'
import { runCommandLine } from '../../../../tools/tasks/commandLine'
/**
 * The up-to-date check (tools/tasks/upToDate.ts, runRecord.ts): a second run skips what passed with the same input
 * hash, the plan saying why; a change runs what it reaches; a run after a failure goes on from the failure; `--force`;
 * the three kinds of state (tools/tasks/defineState.ts); the whole repository as an input (a real git repository in
 * the test's own folder); file lists by argument; one task file given with two spellings of its drive letter; the edge
 * found from `outputFiles` and `inputFiles`, the one found only while running, and none where the order is declared;
 * and what a group's input hash covers. Real task files (fixtures/), in this process.
 */
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { takeWholeRepositoryFingerprint } from '../../../../tools/tasks/takeWholeRepositoryFingerprint'
import { vi } from 'vitest'
import { withStateChange } from '../../../../tools/tasks/runRecord'
import { writeRunRecord } from '../../../../tools/tasks/runRecord'

const TASKS = path.join(import.meta.dirname, 'fixtures', 'tasks')

let dir = ''
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tools-tasks-fresh-'))
  vi.stubEnv(NOTE_ARCHIVE_FOLDER_VARIABLE, path.join(dir, 'archive'))
})
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true })
})

/**
 * Runs a command line in this process with the record, and gives its exit code, what it said, and its plan as data
 * (when one was made); `filesImportedBy` replaces the tool's own.
 */
async function runProgram(line: string, filesImportedBy?: FilesImportedBy) {
  const said: string[] = []
  let plan: Plan | undefined
  const commandLineArguments = line
    .split(' ')
    .filter(Boolean)
    .map((argument) => argument.replace('$DIR', dir))
  const code = await runCommandLine(
    ['--tasks', TASKS, '--root', dir, '--in-process', ...commandLineArguments],
    { stdout: (text) => said.push(text), stderr: (text) => said.push(text) },
    {
      createUpToDateCheck: (flags) =>
        checkUpToDateWithRunRecord(flags, filesImportedBy ? { filesImportedBy } : {}),
      // Asked of every plan, with --plan too: the plan is kept here, and nothing is refused
      findRefusals: (madePlan) => {
        plan = madePlan
        return []
      },
    }
  )
  const text = said
    .join('\n')
    .replaceAll(dir, '$DIR')
    .replace(/\d+(\.\d)? m?s\b/g, 'T')
    .replace(/(\S) {2,}/g, '$1  ')
  return { code, text, plan }
}

/** The line of a run's plan at `position` (from 1), as data. */
function plannedAt(result: { plan: Plan | undefined }, position: number): PlannedInvocation {
  const planned = result.plan?.plannedInvocations[position - 1]
  if (!planned) {
    throw new Error(`the plan has no line ${position}`)
  }
  return planned
}

/** A display name as the plan's data holds it: `$DIR` stands for the test's folder. */
const displayNameInTestFolder = (displayName: string) => displayName.replace('$DIR', dir)

const CHAIN = 'publishSummary.ts tides --dir $DIR'
const line = (text: string, label: string) => text.split('\n').find((one) => one.startsWith(`  ${label}  `)) ?? ''
const runRecordOf = () => readRunRecord(path.join(dir, '.cache', 'tasks', 'record.json'))
const writeFile = (relativePath: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(dir, relativePath)), { recursive: true })
  fs.writeFileSync(path.join(dir, relativePath), text)
}

describe('the functions behind these tasks, called directly (P2)', () => {
  it('run with no runner', async () => {
    expect(await checkTideFunction.checkTide({ dir })).toBe(1)
    await sneakyCountFunction.sneakyCount('tides', { dir })
    expect(await copyCountFunction.copyCount('tides', { dir })).toBe('99')
    await fileToArchiveFunction.fileToArchive('harbour')
    expect(await countArchiveFunction.countArchive({ dir })).toBe(1)
    expect(await listNotesFunction.listNotes({ dir })).toBe(0)
    expect(surveyRepositoryFunction.surveyRepository({ dir })).toBeGreaterThan(0)
  })
})

describe('the record', () => {
  it('skips on a second run what passed with the same input hash, and the plan says why', async () => {
    expect((await runProgram(CHAIN)).code).toBe(0)
    expect(Object.keys(runRecordOf().passedInvocations)).toHaveLength(3)
    const second = await runProgram(`--plan ${CHAIN}`)
    expect(plannedAt(second, 1)).toMatchObject({
      action: 'skipped',
      reason: { kind: 'unchanged', hasIrrelevantStateChanges: false },
      inclusionReasons: [
        {
          kind: 'dependencyOf',
          displayName: displayNameInTestFolder('tallyWords tides --dir $DIR'),
          isConditional: false,
        },
      ],
    })
    expect(line(second.text, '1')).toBe(
      '  1  gatherNotes tides --dir $DIR  skipped  unchanged, passed T ago  for tallyWords tides --dir $DIR'
    )
    expect(plannedAt(second, 3)).toMatchObject({
      action: 'skipped',
      reason: { kind: 'unchanged' },
      inclusionReasons: [],
    })
    expect(line(second.text, '3')).toBe('  3  publishSummary tides --dir $DIR  skipped  unchanged, passed T ago')
  })

  it('runs after a change what the change reaches, and says which file', async () => {
    await runProgram(CHAIN)
    writeFile('in/tides.txt', 'spring tides and neap tides\n')
    const after = await runProgram(CHAIN)
    expect(after.code).toBe(0)
    expect(plannedAt(after, 1)).toMatchObject({
      action: 'run',
      reason: { kind: 'inputFileChanged', filePath: 'in/tides.txt', otherChangedFileCount: 0 },
    })
    expect(plannedAt(after, 2)).toMatchObject({ action: 'run', reason: { kind: 'dependencyChanged' } })
    expect(fs.readFileSync(path.join(dir, 'out', 'summary-tides.txt'), 'utf8')).toBe('tides: 5 words\n')
  })

  it('runs again what it wrote when that is gone, and only that', async () => {
    await runProgram(CHAIN)
    fs.rmSync(path.join(dir, 'out', 'summary-tides.txt'))
    const after = await runProgram(CHAIN)
    expect(plannedAt(after, 3)).toMatchObject({
      action: 'run',
      reason: { kind: 'outputFileChanged', filePath: 'out/summary-tides.txt' },
    })
    expect(after.text).toMatch(/summary\n {2}gatherNotes tides --dir \$DIR {2}skipped/)
  })

  it('goes on from a failure: what passed is skipped, the failed one runs', async () => {
    writeFile('in/refuse-summary', '')
    const failed = await runProgram(CHAIN)
    expect(failed.code).toBe(1)
    fs.rmSync(path.join(dir, 'in', 'refuse-summary'))
    const again = await runProgram(CHAIN)
    expect(again.code).toBe(0)
    expect(line(again.text, '1')).toContain('skipped')
    expect(line(again.text, '2')).toContain('skipped')
    expect(line(again.text, '3')).toContain('  run  ')
  })

  it('runs everything with --force', async () => {
    await runProgram(CHAIN)
    const all = await runProgram(`--plan --force ${CHAIN}`)
    expect(plannedAt(all, 1)).toMatchObject({ action: 'run', reason: { kind: 'forced' } })
    expect(line(all.text, '1')).toContain('run  forced')
  })
})

describe('file lists by argument', () => {
  it('runs a task only for a change to the files of its own arguments', async () => {
    writeFile('in/tides.txt', 'neap tides\n')
    writeFile('in/winds.txt', 'westerly\n')
    await runProgram('gatherNotes.ts tides --dir $DIR gatherNotes.ts winds --dir $DIR')
    writeFile('in/winds.txt', 'westerly gale\n')
    const after = await runProgram('--plan gatherNotes.ts tides --dir $DIR gatherNotes.ts winds --dir $DIR')
    expect(plannedAt(after, 1)).toMatchObject({
      invocation: { displayName: displayNameInTestFolder('gatherNotes tides --dir $DIR') },
      action: 'skipped',
      reason: { kind: 'unchanged' },
    })
    expect(plannedAt(after, 2)).toMatchObject({
      invocation: { displayName: displayNameInTestFolder('gatherNotes winds --dir $DIR') },
      action: 'run',
      reason: { kind: 'inputFileChanged', filePath: 'in/winds.txt' },
    })
  })
})

describe('one task file, two spellings of its drive letter', () => {
  it.runIf(process.platform === 'win32')('is one invocation, and one task in the run record', async () => {
    // As two shells give the one task file: PowerShell with C:, Git Bash with c:
    const declareIn = (driveLetter: string) =>
      defineTask(`file:///${driveLetter}:/repo/tasks/checkTide.ts`, {
        description: 'x',
        parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
        run: () => undefined,
      })
    const [upper, lower] = [declareIn('C'), declareIn('c')]
    const taskArguments = [{ dir }]
    expect(invocationIdOf(upper, taskArguments)).toBe(invocationIdOf(lower, taskArguments))
    expect(invocationIdOf(upper, taskArguments)).toBe(
      `c:/repo/tasks/checktide.ts#checkTide ${JSON.stringify(taskArguments)}`
    )
    const named = [upper, lower].map((task) => {
      const outcome = bindCommandLineArguments(task, ['--dir', dir])
      if (!('typedInvocation' in outcome)) {
        throw new Error('the arguments should parse')
      }
      return { typedInvocation: outcome.typedInvocation, commandLineArguments: ['--dir', dir] }
    })
    const plan = planRun(named)
    if ('refusalMessages' in plan) {
      throw new Error(plan.refusalMessages.join('\n'))
    }
    expect(plan.plannedInvocations).toHaveLength(1)
  })
})

describe('a state with a fingerprint', () => {
  const archive = (name: string) => path.join(dir, 'archive', name)

  it('runs a reader when its fingerprint changed, and skips it when not, the plan looking at it at its turn', async () => {
    expect((await runProgram('countArchive.ts --dir $DIR')).code).toBe(0)
    const plan = await runProgram('--plan countArchive.ts --dir $DIR')
    expect(plannedAt(plan, 1)).toMatchObject({
      action: 'maybe',
      reason: { kind: 'unchanged' },
      decidedAtTurnBecause: { kind: 'fingerprintsTakenAtTurn', stateNames: ['notes.archive'] },
    })
    expect(line(plan.text, '1')).toBe(
      '  1  countArchive --dir $DIR  maybe  unchanged, passed T ago, unless notes.archive changed'
    )
    const unchanged = await runProgram('countArchive.ts --dir $DIR')
    expect(unchanged.text).toContain('countArchive --dir $DIR: skipped: unchanged, passed T ago')
    writeFile('archive/gale.txt', 'a gale\n')
    const changed = await runProgram('countArchive.ts --dir $DIR')
    expect(changed.text).toContain('> countArchive --dir $DIR (state changed: notes.archive)')
    expect(changed.text).toContain('countArchive --dir $DIR: passed')
    expect(fs.readFileSync(path.join(dir, 'out', 'archive-count.txt'), 'utf8')).toBe('1\n')
  })

  it('runs a changer again when the state no longer has the fingerprint it left', async () => {
    await runProgram('fileToArchive.ts harbour')
    expect(Object.values(runRecordOf().passedInvocations)[0]?.changedStateFingerprints).toEqual({
      'notes.archive': 'harbour.txt:17',
    })
    expect((await runProgram('fileToArchive.ts harbour')).text).toContain('fileToArchive harbour: skipped')
    fs.rmSync(archive('harbour.txt'))
    const after = await runProgram('fileToArchive.ts harbour')
    expect(after.text).toContain('> fileToArchive harbour (state changed: notes.archive)')
    expect(after.text).toContain('fileToArchive harbour: passed')
    expect(fs.existsSync(archive('harbour.txt'))).toBe(true)
  })

  it('skips a task that reads and changes the state when only its own change is there, and runs it for another', async () => {
    await runProgram('refileToArchive.ts harbour')
    expect((await runProgram('refileToArchive.ts harbour')).text).toContain('refileToArchive harbour: skipped')
    writeFile('archive/gale.txt', 'a gale\n')
    expect((await runProgram('refileToArchive.ts harbour')).text).toContain(
      '> refileToArchive harbour (state changed: notes.archive)'
    )
  })

  it('puts a changer before every reader of the run, and the plan says why', async () => {
    const plan = await runProgram('--plan countArchive.ts --dir $DIR fileToArchive.ts harbour')
    expect(plannedAt(plan, 1)).toMatchObject({
      invocation: { displayName: 'fileToArchive harbour' },
      action: 'run',
      reason: { kind: 'neverPassed' },
      inclusionReasons: [],
    })
    expect(plannedAt(plan, 2)).toMatchObject({
      invocation: { displayName: displayNameInTestFolder('countArchive --dir $DIR') },
      action: 'run',
      reason: { kind: 'neverPassed' },
      inclusionReasons: [
        { kind: 'readsStateChangedBy', displayName: 'fileToArchive harbour', stateName: 'notes.archive' },
      ],
    })
    expect(line(plan.text, '2')).toBe(
      '  2  countArchive --dir $DIR  run  no pass recorded  after fileToArchive harbour (notes.archive)'
    )
    expect((await runProgram('countArchive.ts --dir $DIR fileToArchive.ts harbour')).code).toBe(0)
    expect(fs.readFileSync(path.join(dir, 'out', 'archive-count.txt'), 'utf8')).toBe('1\n')
  })

  it('fails the invocation whose turn it is when its fingerprint cannot be taken, naming the state', async () => {
    writeFile('not-a-folder', '')
    vi.stubEnv(NOTE_ARCHIVE_FOLDER_VARIABLE, path.join(dir, 'not-a-folder'))
    const result = await runProgram('countArchive.ts --dir $DIR')
    expect(result.code).toBe(1)
    expect(result.text).toContain(
      'countArchive --dir $DIR: failed: Error: the fingerprint of the state notes.archive'
    )
  })
})

describe('a state that only tasks change', () => {
  it('skips a reader until a changer runs, and runs it once one has', async () => {
    await runProgram('listNotes.ts --dir $DIR')
    expect((await runProgram('listNotes.ts --dir $DIR')).text).toContain('listNotes --dir $DIR: skipped')
    await runProgram('refreshNotes.ts tides --dir $DIR --count 2')
    const after = await runProgram('listNotes.ts --dir $DIR')
    expect(plannedAt(after, 1)).toMatchObject({
      action: 'run',
      reason: {
        kind: 'stateChanged',
        stateName: 'notes.index',
        changedBy: displayNameInTestFolder('refreshNotes tides --dir $DIR --count 2'),
      },
    })
    expect(line(after.text, '1')).toBe(
      '  1  listNotes --dir $DIR  run  state changed: notes.index by refreshNotes tides --dir $DIR --count 2'
    )
    expect(fs.readFileSync(path.join(dir, 'out', 'note-list.txt'), 'utf8')).toBe('2 notes\n')
    expect((await runProgram('listNotes.ts --dir $DIR')).text).toContain('listNotes --dir $DIR: skipped')
  })

  it('keeps a reader skipped when its judgement says a change does not matter, and counts a change reported with nothing', async () => {
    await runProgram('listNotes.ts --dir $DIR')
    await runProgram('refreshNotes.ts tides --dir $DIR --count 0')
    const judged = await runProgram('listNotes.ts --dir $DIR')
    expect(plannedAt(judged, 1)).toMatchObject({
      action: 'skipped',
      reason: { kind: 'unchanged', hasIrrelevantStateChanges: true },
    })
    expect(judged.text).toContain(
      'listNotes --dir $DIR: skipped: unchanged, passed T ago (state changes judged irrelevant)'
    )
    await runProgram('refreshNotes.ts tides --dir $DIR --count 0 --silent')
    expect(plannedAt(await runProgram('listNotes.ts --dir $DIR'), 1)).toMatchObject({
      action: 'run',
      reason: {
        kind: 'stateChanged',
        stateName: 'notes.index',
        changedBy: displayNameInTestFolder('refreshNotes tides --dir $DIR --count 0 --silent'),
      },
    })
  })

  it('skips a changer by its input hash, and in one run puts it before the reader, which then runs', async () => {
    await runProgram('listNotes.ts --dir $DIR refreshNotes.ts tides --dir $DIR --count 1')
    const plan = await runProgram('--plan listNotes.ts --dir $DIR refreshNotes.ts tides --dir $DIR --count 1')
    const changer = displayNameInTestFolder('refreshNotes tides --dir $DIR --count 1')
    expect(plannedAt(plan, 1)).toMatchObject({
      invocation: { displayName: changer },
      action: 'skipped',
      reason: { kind: 'unchanged' },
    })
    expect(plannedAt(plan, 2)).toMatchObject({
      inclusionReasons: [{ kind: 'readsStateChangedBy', displayName: changer, stateName: 'notes.index' }],
    })
    const both = await runProgram('listNotes.ts --dir $DIR refreshNotes.ts tides --dir $DIR --count 3')
    expect(plannedAt(both, 2)).toMatchObject({
      action: 'maybe',
      reason: { kind: 'unchanged' },
      decidedAtTurnBecause: {
        kind: 'earlierInvocationMayRun',
        displayName: displayNameInTestFolder('refreshNotes tides --dir $DIR --count 3'),
        edgeKind: 'changesStateItReads',
      },
    })
    expect(line(both.text, '2')).toBe(
      '  2  listNotes --dir $DIR  maybe  unchanged, passed T ago, unless refreshNotes tides --dir $DIR --count 3 runs  after refreshNotes tides --dir $DIR --count 3 (notes.index)'
    )
    expect(fs.readFileSync(path.join(dir, 'out', 'note-list.txt'), 'utf8')).toBe('4 notes\n')
  })

  it('runs a reader after a changer that failed or was stopped half way, which may have changed the state', async () => {
    await runProgram('listNotes.ts --dir $DIR')
    expect((await runProgram('refreshNotes.ts tides --dir $DIR --count 2 --break-off')).code).toBe(1)
    const after = await runProgram('listNotes.ts --dir $DIR')
    expect(plannedAt(after, 1)).toMatchObject({
      action: 'run',
      reason: {
        kind: 'stateChanged',
        stateName: 'notes.index',
        changedBy: displayNameInTestFolder('refreshNotes tides --dir $DIR --count 2 --break-off'),
      },
    })
    expect(fs.readFileSync(path.join(dir, 'out', 'note-list.txt'), 'utf8')).toBe('2 notes\n')
  })

  it('runs a reader after a changer that started and never ended (the process was killed)', async () => {
    await runProgram('listNotes.ts --dir $DIR')
    // As the run record stands while a changer runs: its turn came, and nothing after
    const check = checkUpToDateWithRunRecord({
      rootFolder: dir,
      runRecordPath: path.join(dir, '.cache', 'tasks', 'record.json'),
      ignoreRunRecord: false,
    })
    const outcome = bindCommandLineArguments(refreshNotes, ['tides', '--dir', dir, '--count', '1'])
    if (!('typedInvocation' in outcome)) {
      throw new Error('the arguments should parse')
    }
    const plan = planRun(
      [{ typedInvocation: outcome.typedInvocation, commandLineArguments: undefined }],
      check.planOptions
    )
    if ('refusalMessages' in plan) {
      throw new Error(plan.refusalMessages.join('\n'))
    }
    const [planned] = plan.plannedInvocations
    if (!planned) {
      throw new Error('refreshNotes should be planned')
    }
    expect(await check.executeOptions.decideAtTurn?.(planned.invocation)).toMatchObject({ shouldRun: true })
    expect(plannedAt(await runProgram('--plan listNotes.ts --dir $DIR'), 1)).toMatchObject({
      action: 'run',
      reason: {
        kind: 'stateChanged',
        stateName: 'notes.index',
        changedBy: displayNameInTestFolder('refreshNotes tides --dir $DIR --count 1'),
      },
    })
  })

  it('keeps the newest changes only, and runs a reader whose last pass is older than all of them', async () => {
    await runProgram('listNotes.ts --dir $DIR')
    const record = runRecordOf()
    const [readerEntry] = Object.values(record.passedInvocations)
    if (!readerEntry) {
      throw new Error('listNotes should have passed')
    }
    /** The run record with `count` changes after the reader's pass, each judged not to matter to it. */
    const withChanges = (count: number): RunRecord => {
      let log: StateChangeLog | undefined
      for (let index = 1; index <= count; index++) {
        log = withStateChange(log, {
          changedAtMs: readerEntry.passedAtMs + index,
          changedBy: 'refreshNotes',
          reportedChanges: [{ addedNoteCount: 0 }],
        })
      }
      const stateChangeLogs: Record<string, StateChangeLog> = log ? { 'notes.index': log } : {}
      return { ...record, stateChangeLogs }
    }
    const runRecordPath = path.join(dir, '.cache', 'tasks', 'record.json')
    writeRunRecord(runRecordPath, withChanges(KEPT_STATE_CHANGE_COUNT))
    expect(plannedAt(await runProgram('--plan listNotes.ts --dir $DIR'), 1)).toMatchObject({
      action: 'skipped',
      reason: { kind: 'unchanged', hasIrrelevantStateChanges: true },
    })
    writeRunRecord(runRecordPath, withChanges(KEPT_STATE_CHANGE_COUNT + 1))
    expect(runRecordOf().stateChangeLogs['notes.index']?.changes).toHaveLength(KEPT_STATE_CHANGE_COUNT)
    const dropped = await runProgram('--plan listNotes.ts --dir $DIR')
    expect(plannedAt(dropped, 1)).toMatchObject({
      action: 'run',
      reason: { kind: 'stateChangedMoreThanRecorded', stateName: 'notes.index' },
    })
    expect(line(dropped.text, '1')).toBe(
      '  1  listNotes --dir $DIR  run  state changed: notes.index (more changes than recorded)'
    )
  })

  it('ends the run when a task reports a change of a state it does not declare (P7)', async () => {
    const result = await runProgram('refreshNotes.ts tides --dir $DIR --count 1 --strict')
    expect(result.code).toBe(1)
    expect(result.text).toContain(
      'the run was ended: refreshNotes tides --dir $DIR --count 1 --strict reported a change of the state notes.archive, which its task does not declare: add the state to the changesState of refreshNotes, so that the tasks that read it run after it (P6)'
    )
  })
})

describe('a state that cannot be checked', () => {
  it('runs a reader every time, and the plan says why', async () => {
    await runProgram('checkTide.ts --dir $DIR')
    const plan = await runProgram('--plan checkTide.ts --dir $DIR')
    expect(plannedAt(plan, 1)).toMatchObject({
      action: 'run',
      reason: { kind: 'stateCannotBeChecked', stateName: 'tide.online', access: 'reads' },
    })
    expect(line(plan.text, '1')).toBe('  1  checkTide --dir $DIR  run  cannot check state: tide.online')
    await runProgram('checkTide.ts --dir $DIR')
    expect(fs.readFileSync(path.join(dir, 'out', 'tide.txt'), 'utf8')).toBe('2\n')
  })
})

describe('the whole repository', () => {
  const git = (...gitArguments: string[]) => {
    runProgramSync('git', ['-c', 'user.name=Harbour Master', '-c', 'user.email=harbour@example.com', ...gitArguments], {
      cwd: dir,
    })
  }
  const makeRepository = () => {
    git('init', '--quiet')
    writeFile('.gitignore', '.cache/\nscratch.log\n')
    writeFile('berths.txt', 'A1 A2\n')
    git('add', '.')
    git('commit', '--quiet', '-m', 'the berths')
  }
  const SURVEY = 'surveyRepository.ts --dir $DIR'

  it('skips a reader when nothing changed, and runs it for a changed tracked file and a new file, not an ignored one', async () => {
    makeRepository()
    expect((await runProgram(SURVEY)).code).toBe(0)
    const skipped = { action: 'skipped', reason: { kind: 'unchanged' } }
    const repositoryChanged = { action: 'run', reason: { kind: 'repositoryChanged' } }
    expect(plannedAt(await runProgram(`--plan ${SURVEY}`), 1)).toMatchObject(skipped)
    writeFile('scratch.log', 'ignored\n')
    expect(plannedAt(await runProgram(`--plan ${SURVEY}`), 1)).toMatchObject(skipped)
    writeFile('berths.txt', 'A1 A2 A3\n')
    const changed = await runProgram(SURVEY)
    expect(plannedAt(changed, 1)).toMatchObject(repositoryChanged)
    expect(line(changed.text, '1')).toBe('  1  surveyRepository --dir $DIR  run  repository changed')
    writeFile('moorings/new.txt', 'B1\n')
    expect(plannedAt(await runProgram(SURVEY), 1)).toMatchObject(repositoryChanged)
    expect(plannedAt(await runProgram(SURVEY), 1)).toMatchObject(skipped)
    git('add', '.')
    git('commit', '--quiet', '-m', 'more berths')
    expect(plannedAt(await runProgram(`--plan ${SURVEY}`), 1)).toMatchObject(repositoryChanged)
  })

  it('leaves its own run record out of the repository where git does not ignore it', async () => {
    makeRepository()
    writeFile('.gitignore', 'scratch.log\n')
    git('add', '.')
    git('commit', '--quiet', '-m', 'the cache is not ignored')
    expect((await runProgram(SURVEY)).code).toBe(0)
    expect(plannedAt(await runProgram(`--plan ${SURVEY}`), 1)).toMatchObject({
      action: 'skipped',
      reason: { kind: 'unchanged' },
    })
  })

  it('puts every writer of the run before a reader of the whole repository', async () => {
    makeRepository()
    const plan = await runProgram(`--plan ${SURVEY} gatherNotes.ts tides --dir $DIR`)
    const writer = displayNameInTestFolder('gatherNotes tides --dir $DIR')
    expect(plannedAt(plan, 1).invocation.displayName).toBe(writer)
    expect(plannedAt(plan, 2)).toMatchObject({
      invocation: { displayName: displayNameInTestFolder('surveyRepository --dir $DIR') },
      inclusionReasons: [{ kind: 'readsFileWrittenBy', displayName: writer, files: 'the whole repository' }],
    })
  })

  it('puts a writer that reads the whole repository itself (a formatter) before a reader of it that writes nothing', async () => {
    makeRepository()
    const plan = await runProgram(`--plan ${SURVEY} tidyRepository.ts --dir $DIR`)
    expect(plan.text.split('\n').slice(2, 4)).toEqual([
      '  1  tidyRepository --dir $DIR  run  no pass recorded',
      '  2  surveyRepository --dir $DIR  run  no pass recorded  after tidyRepository --dir $DIR (the whole repository)',
    ])
  })

  it('keeps a writer after a reader of the whole repository when its declaration says so, with no cycle', async () => {
    makeRepository()
    const plan = await runProgram('--plan announceSurvey.ts --dir $DIR')
    expect(plannedAt(plan, 1)).toMatchObject({
      invocation: { displayName: displayNameInTestFolder('surveyRepository --dir $DIR') },
      inclusionReasons: [
        {
          kind: 'dependencyOf',
          displayName: displayNameInTestFolder('announceSurvey --dir $DIR'),
          isConditional: false,
        },
      ],
    })
    expect(plannedAt(plan, 2)).toMatchObject({
      invocation: { displayName: displayNameInTestFolder('announceSurvey --dir $DIR') },
      inclusionReasons: [],
    })
  })

  it('never skips a reader outside a git checkout, and the plan says why', async () => {
    await runProgram(SURVEY)
    const plan = await runProgram(`--plan ${SURVEY}`)
    expect(plannedAt(plan, 1)).toMatchObject({ action: 'run', reason: { kind: 'repositoryCannotBeChecked' } })
    expect(line(plan.text, '1')).toBe(
      '  1  surveyRepository --dir $DIR  run  cannot check repository: $DIR is not in a git checkout'
    )
  })

  it('has a fingerprint that a deleted file and a staged one change too', () => {
    makeRepository()
    const fingerprint = () => {
      const taken = takeWholeRepositoryFingerprint(dir)
      if (!('fingerprint' in taken)) {
        throw new Error(taken.whyUnavailable)
      }
      return taken.fingerprint
    }
    const clean = fingerprint()
    expect(fingerprint()).toBe(clean)
    fs.rmSync(path.join(dir, 'berths.txt'))
    const deleted = fingerprint()
    expect(deleted).not.toBe(clean)
    writeFile('berths.txt', 'A1 A2\n')
    expect(fingerprint()).toBe(clean)
    writeFile('quay.txt', 'Q\n')
    git('add', 'quay.txt')
    expect(fingerprint()).not.toBe(clean)
  })

  it('has a fingerprint that sees inside a repository of its own within it, which git lists as one entry', () => {
    makeRepository()
    writeFile('charts/depths.txt', '4 m\n')
    runProgramSync('git', ['init', '--quiet'], { cwd: path.join(dir, 'charts') })
    const fingerprint = () => {
      const taken = takeWholeRepositoryFingerprint(dir)
      if (!('fingerprint' in taken)) {
        throw new Error(taken.whyUnavailable)
      }
      return taken.fingerprint
    }
    const before = fingerprint()
    writeFile('charts/depths.txt', '3 m\n')
    expect(fingerprint()).not.toBe(before)
  })
})

describe('edges from what is written and read', () => {
  it('puts a reader after the writer it does not declare, and says so in the plan', async () => {
    const plan = await runProgram('--plan copyCount.ts tides --dir $DIR tallyWords.ts tides --dir $DIR')
    expect(plannedAt(plan, 3)).toMatchObject({
      invocation: { displayName: displayNameInTestFolder('copyCount tides --dir $DIR') },
      inclusionReasons: [
        {
          kind: 'readsFileWrittenBy',
          displayName: displayNameInTestFolder('tallyWords tides --dir $DIR'),
          files: 'out/count-*.txt',
        },
      ],
    })
    expect(plan.text.split('\n').slice(0, 5)).toEqual([
      'plan',
      '  #  task  action  reason  in the run',
      '  1  gatherNotes tides --dir $DIR  run  no pass recorded  for tallyWords tides --dir $DIR',
      '  2  tallyWords tides --dir $DIR  run  no pass recorded',
      '  3  copyCount tides --dir $DIR  run  no pass recorded  after tallyWords tides --dir $DIR (out/count-*.txt)',
    ])
    expect(plan.text).toContain(
      'note: copyCount tides --dir $DIR reads what tallyWords tides --dir $DIR writes (out/count-*.txt): the runner put it after it'
    )
  })

  it('adds no edge and says nothing where a declared dependency already orders them, through a group', async () => {
    const plan = await runProgram('--plan copyTallies.ts --dir $DIR')
    expect(plan.text.split('\n').map((one) => one.split('  ')[2])).toEqual([
      undefined,
      'task',
      'gatherNotes tides --dir $DIR',
      'tallyWords tides --dir $DIR',
      'tallyTopics --dir $DIR',
      'copyTallies --dir $DIR',
    ])
    expect(plan.text).not.toContain('note:')
  })

  it('makes a reader wait for the pass of a writer a hook already puts before it, and says nothing of it', async () => {
    const plan = await runProgram('--plan copyCount.ts tides --dir $DIR presetCount.ts tides --dir $DIR')
    const writer = displayNameInTestFolder('presetCount tides --dir $DIR')
    expect(plannedAt(plan, 1)).toMatchObject({
      invocation: { displayName: writer },
      inclusionReasons: [
        { kind: 'runsBefore', displayName: displayNameInTestFolder('copyCount tides --dir $DIR') },
      ],
    })
    expect(plannedAt(plan, 2)).toMatchObject({
      inclusionReasons: [{ kind: 'readsFileWrittenBy', displayName: writer, files: 'out/count-*.txt' }],
    })
    expect(plan.text).not.toContain('note:')
  })

  it('makes a reader again when a task wrote what it read without saying so, and names the edge to declare', async () => {
    writeFile('out/count-tides.txt', '3\n')
    const result = await runProgram('copyCount.ts tides --dir $DIR sneakyCount.ts tides --dir $DIR')
    expect(result.code).toBe(0)
    expect(fs.readFileSync(path.join(dir, 'out', 'copy-tides.txt'), 'utf8')).toBe('99\n')
    expect(result.text).toContain(
      'note: sneakyCount tides --dir $DIR wrote out/count-tides.txt, which copyCount tides --dir $DIR reads, and nothing ordered them: declare it in the outputFiles of sneakyCount and the inputFiles of copyCount; copyCount tides --dir $DIR was invalidated and runs again'
    )
    expect(result.text).toMatch(/copyCount tides --dir \$DIR {2}passed {2}T {2}invalidated and run again once/)
  })
})

describe("a group's input hash", () => {
  it('leaves out what it reaches only through the task file of a task it depends on, whose input hash covers it', async () => {
    // A repository's own filesImportedBy, which gives every file at once: here tallyWords' task file reaches a helper
    const helper = path.join(dir, 'countingHelper.ts')
    fs.writeFileSync(helper, 'export const separator = " "\n')
    const base = followRelativeImports()
    const filesImportedBy: FilesImportedBy = (file) => {
      const files = base(file)
      return files.some(
        (one) => one.endsWith(`${path.sep}tallyWords.ts`) && one.includes(`${path.sep}tasks${path.sep}`)
      )
        ? [...files, helper]
        : files
    }
    await runProgram(CHAIN, filesImportedBy)
    const summaryEntry = () => {
      const [entry] = Object.entries(runRecordOf().passedInvocations)
        .filter(([invocationId]) => invocationId.includes('#publishSummary '))
        .map(([, one]) => one)
      if (!entry) {
        throw new Error('publishSummary should have passed')
      }
      return entry
    }
    const filesBefore = Object.keys(summaryEntry().inputFileHashes)
    expect(filesBefore.some((file) => file.toLowerCase().endsWith('/functions/publishsummary.ts'))).toBe(true)
    expect(filesBefore.some((file) => file.toLowerCase().endsWith('/functions/tallywords.ts'))).toBe(false)
    expect(filesBefore).not.toContain('countingHelper.ts')
    const hashBefore = summaryEntry().inputHash
    fs.writeFileSync(helper, 'export const separator = "\\t"\n')
    const after = await runProgram(CHAIN, filesImportedBy)
    expect(plannedAt(after, 2)).toMatchObject({
      invocation: { displayName: displayNameInTestFolder('tallyWords tides --dir $DIR') },
      action: 'run',
      reason: { kind: 'inputFileChanged', filePath: 'countingHelper.ts', otherChangedFileCount: 0 },
    })
    expect(plannedAt(after, 3)).toMatchObject({ action: 'run', reason: { kind: 'dependencyChanged' } })
    expect(Object.keys(summaryEntry().inputFileHashes)).toEqual(filesBefore)
    expect(summaryEntry().inputHash).not.toBe(hashBefore)
  })
})
