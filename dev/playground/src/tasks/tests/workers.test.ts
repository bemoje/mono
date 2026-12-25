// Whole, as the tasks do: a function and its task share a name (P4)
import * as exitEarlyFunction from './fixtures/functions/exitEarly'
import * as refreshNotesFunction from './fixtures/functions/refreshNotes'
import * as spinOnFunction from './fixtures/functions/spinOn'
import * as waitForStopFunction from './fixtures/functions/waitForStop'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { checkUpToDateWithRunRecord } from '../../../../tools/tasks/upToDate'
import { describe } from 'vitest'
import { expect } from 'vitest'
/**
 * Each task in a worker of its own (tools/tasks/workers.ts, worker.ts), and stopping (design 6.4): real task files
 * (fixtures/) loaded as TypeScript in workers started with `--import tsx`, their results back as data, a failure and an
 * early exit ending only their worker, the four ways the two stop facts stop a task, and reports of a change of a
 * state from a worker.
 */
import fs from 'node:fs'
import { it } from 'vitest'
import { moduleLoadingFlags } from '../../../../tools/tasks/workers'
import os from 'node:os'
import path from 'node:path'
import { runCommandLine } from '../../../../tools/tasks/commandLine'
import { workerExecutor } from '../../../../tools/tasks/workers'

const TASKS = path.join(import.meta.dirname, 'fixtures', 'tasks')

let dir = ''
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tools-tasks-'))
})
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true })
})

/**
 * Runs a command line with every task in a worker, and gives its exit code and what it said; `record`: with the record.
 */
async function run(line: string, stop?: AbortSignal, record = false) {
  const err: string[] = []
  const commandLineArguments = line
    .split(' ')
    .filter(Boolean)
    .map((argument) => argument.replace('$DIR', dir))
  const code = await runCommandLine(
    ['--tasks', TASKS, '--root', dir, ...commandLineArguments],
    { stdout: (text) => err.push(text), stderr: (text) => err.push(text) },
    {
      createExecutor: () => workerExecutor({ execArgv: ['--import', 'tsx'] }),
      ...(record ? { createUpToDateCheck: checkUpToDateWithRunRecord } : {}),
    },
    stop
  )
  return { code, err: err.join('\n').replaceAll(dir, '$DIR') }
}

describe('the functions behind these tasks, called directly (P2)', () => {
  it('run with no runner: no stop signal fires, a report of a change goes nowhere', async () => {
    expect(await waitForStopFunction.waitForStop({ ms: 1 })).toBe('waited')
    expect(spinOnFunction.spinOn({ ms: 1 })).toBe('spun')
    await refreshNotesFunction.refreshNotes('tides', {
      dir,
      count: 1,
      silent: false,
      strict: true,
      breakOff: false,
    })
    expect(fs.readFileSync(path.join(dir, 'notes-index.txt'), 'utf8')).toBe('fresh note on tides\n')
    expect(typeof exitEarlyFunction.exitEarly).toBe('function')
  })
})

describe("a worker's flags: those of the runner's process that load modules", () => {
  it('keeps both spellings of each, in their order, with their values', () => {
    expect(
      moduleLoadingFlags([
        '--import',
        'tsx',
        '--conditions=development',
        '-r',
        './setup.cjs',
        '--enable-source-maps',
        '--import=./hooks.mjs',
        '--loader',
        'ts-node/esm',
        '-C',
        'browser',
        '--require=./more.cjs',
        '--experimental-loader=./loader.mjs',
      ])
    ).toEqual([
      '--import',
      'tsx',
      '--conditions=development',
      '-r',
      './setup.cjs',
      '--enable-source-maps',
      '--import=./hooks.mjs',
      '--loader',
      'ts-node/esm',
      '-C',
      'browser',
      '--require=./more.cjs',
      '--experimental-loader=./loader.mjs',
    ])
  })

  it('drops every other flag, and keeps no flag whose value is missing', () => {
    expect(
      moduleLoadingFlags([
        '--inspect',
        '--import',
        'tsx',
        '--input-type=module',
        '--max-old-space-size=4096',
        '--title',
        'x',
      ])
    ).toEqual(['--import', 'tsx'])
    expect(moduleLoadingFlags(['--inspect-brk=0', '--import'])).toEqual([])
  })

  it('keeps the switches that change how modules load, also in their --no- form', () => {
    expect(
      moduleLoadingFlags([
        '--experimental-transform-types',
        '--no-experimental-strip-types',
        '--preserve-symlinks',
        '--no-warnings',
        '--experimental-vm-modules',
      ])
    ).toEqual([
      '--experimental-transform-types',
      '--no-experimental-strip-types',
      '--preserve-symlinks',
      '--experimental-vm-modules',
    ])
  })
})

describe('tasks in workers', () => {
  it('runs a chain of TypeScript tasks, each in its worker', async () => {
    const result = await run('-c 2 publishSummary.ts tides now --dir $DIR')
    expect(result.code).toBe(0)
    expect(fs.readFileSync(path.join(dir, 'out', 'summary-tides.txt'), 'utf8')).toBe('tides: 3 words (now)\n')
  })

  it('records what a task threw, and a task that ends its process ends only its worker', async () => {
    fs.mkdirSync(path.join(dir, 'in'))
    fs.writeFileSync(path.join(dir, 'in', 'refuse-summary'), '')
    const result = await run('-k exitEarly.ts --code 3 publishSummary.ts tides --dir $DIR')
    expect(result.code).toBe(1)
    expect(result.err).toMatch(
      /exitEarly --code 3 +failed .*it ended its worker \(exit code 3\) before giving a result/
    )
    expect(result.err).toMatch(/publishSummary tides --dir \$DIR +failed .*Error: the summary of tides is refused/)
    expect(result.err).toMatch(/tallyWords tides --dir \$DIR +passed/)
  })

  it('stops each running task as its two stop facts say when the run is asked to stop', async () => {
    const stop = new AbortController()
    setTimeout(() => stop.abort(), 1500)
    const started = Date.now()
    const result = await run(
      '-c 3 waitForStop.ts --ms 60000 spinOn.ts --ms 60000 closeLogbook.ts --dir $DIR --ms 60000 gatherNotes.ts tides --dir $DIR',
      stop.signal
    )
    expect(Date.now() - started).toBeLessThan(20_000)
    expect(result.code).toBe(1)
    // Listens and is safe to kill: given the signal, it ends itself
    expect(result.err).toMatch(/waitForStop --ms 60000 +stopped/)
    // Safe to kill and does not listen: ended at once
    expect(result.err).toMatch(/spinOn --ms 60000 +stopped/)
    // Listens and is not safe to kill: given the signal, and waited for while it closes what it holds
    expect(fs.readFileSync(path.join(dir, 'out', 'logbook.txt'), 'utf8')).toBe('closed when asked to stop\n')
    expect(result.err).toMatch(/closeLogbook --dir \$DIR --ms 60000 +passed/)
    expect(result.err).toMatch(/gatherNotes tides --dir \$DIR +not run +the run stopped: it was asked to stop/)
  })

  it('takes the changes a task reports of a state from its worker', async () => {
    const once = await run('listNotes.ts --dir $DIR', undefined, true)
    expect(once.code).toBe(0)
    const nothingAdded = await run(
      'refreshNotes.ts tides --dir $DIR --count 0 listNotes.ts --dir $DIR',
      undefined,
      true
    )
    expect(nothingAdded.err).toMatch(/listNotes --dir \$DIR +skipped/)
    const added = await run('refreshNotes.ts tides --dir $DIR --count 2 listNotes.ts --dir $DIR', undefined, true)
    expect(added.err).toMatch(/listNotes --dir \$DIR +passed/)
    expect(fs.readFileSync(path.join(dir, 'out', 'note-list.txt'), 'utf8')).toBe('2 notes\n')
  })

  it('ends the run for a report from a worker of a state its task does not declare (P7)', async () => {
    const undeclared = await run('refreshNotes.ts tides --dir $DIR --count 1 --strict')
    expect(undeclared.code).toBe(1)
    expect(undeclared.err).toContain(
      'the run was ended: refreshNotes tides --dir $DIR --count 1 --strict reported a change of the state notes.archive, which its task does not declare'
    )
  })
})
