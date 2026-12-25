import * as announceDoneFunction from './fixtures/functions/announceDone'
import * as clearOutputFunction from './fixtures/functions/clearOutput'
import * as cycleEastFunction from './fixtures/functions/cycleEast'
import * as cycleWestFunction from './fixtures/functions/cycleWest'
import * as freshStartFunction from './fixtures/functions/freshStart'
// Whole, as the tasks do (`(await import(...)).name`): a function and its task share a name (P4)
import * as gatherNotesFunction from './fixtures/functions/gatherNotes'
import * as publishSummaryFunction from './fixtures/functions/publishSummary'
import * as tallyWordsFunction from './fixtures/functions/tallyWords'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
/**
 * The command line of the task runner (tools/tasks/commandLine.ts), with real task files (fixtures/tasks/, whose
 * functions are fixtures/functions/), run in this process: the command-line arguments split at task file names, help,
 * the list, the errors of every part together, the refusals, the plan alone, and a chain of three tasks with their own
 * arguments.
 */
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { runCommandLine } from '../../../../tools/tasks/commandLine'
import { runnerFlagsParser } from '../../../../tools/tasks/commandLine'
import { splitCommandLineByTask } from '../../../../tools/tasks/commandLine'

const TASKS = path.join(import.meta.dirname, 'fixtures', 'tasks')

let dir = ''
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tools-tasks-'))
})
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true })
})

/** Runs a command line in this process, and gives its exit code and what it wrote. */
async function run(line: string) {
  const out: string[] = []
  const err: string[] = []
  const commandLineArguments = line
    .split(' ')
    .filter(Boolean)
    .map((argument) => argument.replace('$DIR', dir))
  const code = await runCommandLine(['--tasks', TASKS, '--root', dir, '--in-process', ...commandLineArguments], {
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  })
  // Columns are padded to the folder's real length: two spaces between columns, whatever the width
  const tidy = (lines: string[]) =>
    lines
      .join('\n')
      .replaceAll(dir, '$DIR')
      .replace(/\d+(\.\d)? m?s\b/g, 'T')
      .replace(/(\S) {2,}/g, '$1  ')
  return { code, out: tidy(out), err: tidy(err) }
}

describe('the command-line arguments', () => {
  it('split where an argument is a task file, a lone -- between tasks ignored', () => {
    const isTask = (argument: string) => argument === 'a.ts' || argument === 'b.ts'
    expect(splitCommandLineByTask(['-c', '2', '--', 'a.ts', 'x', '--y', '--', 'b.ts', '--', 'z'], isTask)).toEqual(
      {
        runnerArguments: ['-c', '2'],
        taskParts: [
          { taskFile: 'a.ts', commandLineArguments: ['x', '--y'] },
          { taskFile: 'b.ts', commandLineArguments: ['--', 'z'] },
        ],
      }
    )
  })
})

describe('the runner flag --force and a task option --force', () => {
  it('are told apart by where they stand: before the first task file name the runner has it, after a name the task', () => {
    const isTask = (argument: string) => argument === 'build.ts' || argument === 'deploy.ts'
    const split = splitCommandLineByTask(['--force', 'build.ts', 'deploy.ts', '1.2', '--force'], isTask)
    expect(split).toEqual({
      runnerArguments: ['--force'],
      taskParts: [
        { taskFile: 'build.ts', commandLineArguments: [] },
        { taskFile: 'deploy.ts', commandLineArguments: ['1.2', '--force'] },
      ],
    })
    const parsed = runnerFlagsParser.parse(split.runnerArguments)
    expect('taskArguments' in parsed && parsed.taskArguments[0].force).toBe(true)
  })

  it('refuse the old spellings --all, -a and --record as unknown flags', async () => {
    for (const old of ['--all', '-a', '--record x']) {
      const result = await run(`${old} --plan publishSummary.ts tides --dir $DIR`)
      expect(result.code).toBe(1)
      expect(result.err).toContain(`error: unknown`)
    }
  })
})

describe('a function works the same whoever calls it (P2)', () => {
  it('runs when called directly, with no runner', async () => {
    expect(await gatherNotesFunction.gatherNotes('tides', { dir })).toEqual({ lines: 1 })
    expect(await tallyWordsFunction.tallyWords('tides', { dir })).toEqual({ words: 3 })
    expect(await publishSummaryFunction.publishSummary('tides', ['now'], { dir, loud: false })).toBe(
      'tides: 3 words (now)'
    )
    expect(freshStartFunction.freshStart({ dir: 'x' })).toBe('fresh start in x')
    expect([cycleEastFunction.cycleEast(), cycleWestFunction.cycleWest()]).toEqual(['east', 'west'])
    await announceDoneFunction.announceDone({ dir })
    await clearOutputFunction.clearOutput({ dir })
    expect(fs.existsSync(path.join(dir, 'out'))).toBe(false)
  })
})

describe('the command line', () => {
  it('runs a chain of three tasks, each with its own arguments, and says its plan and summary', async () => {
    const result = await run(
      'gatherNotes.ts tides --dir $DIR tallyWords.ts tides --dir $DIR publishSummary.ts tides spring neap --loud --dir $DIR'
    )
    expect(result.code).toBe(0)
    expect(fs.readFileSync(path.join(dir, 'out', 'summary-tides.txt'), 'utf8')).toBe(
      'TIDES: 3 WORDS (SPRING, NEAP)\n'
    )
    expect(result.err).toContain(
      [
        'plan',
        '  #  task  action  reason  in the run',
        '  1  gatherNotes tides --dir $DIR  run  not checked  for tallyWords tides --dir $DIR',
        '  2  tallyWords tides --dir $DIR  run  not checked  for publishSummary tides spring neap --loud --dir $DIR',
        '  3  publishSummary tides spring neap --loud --dir $DIR  run  not checked',
      ].join('\n')
    )
    expect(result.err).toContain('summary\n  gatherNotes tides --dir $DIR')
  })

  it('says the plan alone and runs nothing', async () => {
    const result = await run('--plan publishSummary.ts tides --dir $DIR')
    expect(result.code).toBe(0)
    expect(result.out).toBe(
      [
        'plan',
        '  #  task  action  reason  in the run',
        '  1  gatherNotes tides --dir $DIR  run  not checked  for tallyWords tides --dir $DIR',
        '  2  tallyWords tides --dir $DIR  run  not checked  for publishSummary tides --dir $DIR',
        '  3  publishSummary tides --dir $DIR  run  not checked',
      ].join('\n')
    )
    expect(fs.existsSync(path.join(dir, 'out'))).toBe(false)
  })

  it("shows a task's help after its name, and the runner's before any", async () => {
    const task = await run('publishSummary.ts --help')
    expect(task.code).toBe(0)
    expect(task.out).toBe(
      [
        'publishSummary.ts: Write the summary of a topic',
        '',
        'Usage: <topic> [extra...] [options]',
        '',
        'Arguments:',
        '  <topic>',
        '  [extra...]  Words to add to the summary',
        '',
        'Options:',
        '      --dir <value>  The folder to work in (required)',
        '      --loud  In capitals',
        '  -h, --help  Show this help',
        '',
        'Depends on: tallyWords',
      ].join('\n')
    )
    const runner = await run('-h')
    expect(runner.out).toContain('Usage: tasks [runner flags] <task file> [its arguments]')
  })

  it('lists the tasks of the folders with their descriptions', async () => {
    const result = await run('--list')
    expect(result.out.split('\n')).toContain('publishSummary.ts  Write the summary of a topic')
  })

  it('shows the errors of every part together, each with its usage, and runs nothing', async () => {
    const result = await run('gatherNotes.ts --dir $DIR tallyWords.ts a b')
    expect(result.code).toBe(1)
    expect(result.err).toContain('gatherNotes.ts --dir $DIR\n  error: missing <topic>')
    expect(result.err).toContain('tallyWords.ts a b\n  error: an argument too many: b\n  error: missing --dir')
    expect(result.err).toContain('  Usage: <topic> [options]')
  })

  it('refuses a task that deletes reached but not named, and runs it when named', async () => {
    const refused = await run('freshStart.ts --dir $DIR')
    expect(refused.code).toBe(1)
    expect(refused.err).toBe(
      [
        'refused, nothing was run:',
        '- clearOutput is destructive (isDestructive), and freshStart --dir $DIR depends on it without it being named: a destructive task runs only when it is named on the command line',
      ].join('\n')
    )
    const named = await run('clearOutput.ts --dir $DIR freshStart.ts --dir $DIR')
    expect(named.code).toBe(0)
  })

  it('refuses a cycle before anything runs', async () => {
    const result = await run('cycleEast.ts')
    expect(result.code).toBe(1)
    expect(result.err).toContain(
      '  cycleEast waits for cycleWest: cycleEast depends on it (dependsOn)\n  cycleWest waits for cycleEast: cycleEast runs before it (runsBefore)'
    )
  })

  it('refuses an argument that names no task', async () => {
    const result = await run('nothing.ts')
    expect(result.code).toBe(1)
    expect(result.err).toContain('error: nothing.ts is no task of')
  })

  it('fails with exit code 1 when a task fails, and says what was not run', async () => {
    fs.mkdirSync(path.join(dir, 'in'))
    fs.writeFileSync(path.join(dir, 'in', 'refuse-summary'), '')
    const result = await run('publishSummary.ts tides --dir $DIR announceDone.ts --dir $DIR')
    expect(result.code).toBe(1)
    expect(result.err).toMatch(/publishSummary tides --dir \$DIR +failed .*the summary of tides is refused/)
    expect(result.err).toMatch(/announceDone --dir \$DIR +not run +publishSummary tides --dir \$DIR failed/)
  })
})
