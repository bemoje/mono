import type { CallOutcome } from '../../../../tools/tasks/runner'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { call } from '../../../../tools/tasks/runner'
import { createRunner } from '../../../../tools/tasks/runner'
import { describe } from 'vitest'
import { exampleRunner } from './fixtures/exampleRunner'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
/**
 * The TypeScript call and a repository's own runner (tools/tasks/runner.ts), with the example runner
 * (fixtures/exampleRunner.ts): arguments checked by the compiler, results typed per task, the wrapper around every
 * task's run seeing its `metadata` as the repository's type, a `metadata` refused before anything starts, and the
 * command line of it.
 */
import fs from 'node:fs'
import { gatherNotes } from './fixtures/tasks/gatherNotes'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { publishSummary } from './fixtures/tasks/publishSummary'
import { readExampleMetadata } from './fixtures/exampleRunner'
import { sneakyCount } from './fixtures/tasks/sneakyCount'
import { tallyWords } from './fixtures/tasks/tallyWords'

let dir = ''
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tools-tasks-runner-'))
})
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true })
})

describe('the TypeScript call', () => {
  it('checks each call against its task, and types each result as its task gives it', async () => {
    const runner = createRunner({ rootFolder: dir })
    const report = await runner.run(
      [call(publishSummary, 'tides', ['now'], { dir, loud: true }), call(tallyWords, 'tides', { dir })],
      { runInProcess: true }
    )
    expectTypeOf(report.callOutcomes).toEqualTypeOf<[CallOutcome<string>, CallOutcome<{ words: number }>]>()
    const [summary, count] = report.callOutcomes
    expect(summary).toMatchObject({ state: 'passed', result: 'TIDES: 3 WORDS (NOW)' })
    expect(count).toMatchObject({ state: 'passed', result: { words: 3 } })
    if (summary.state === 'passed') {
      expectTypeOf(summary.result).toEqualTypeOf<string>()
    }
    expect(report.allOutcomes.map((one) => [one.invocation.displayName, one.state])).toEqual([
      [`gatherNotes tides --dir ${dir}`, 'passed'],
      [`tallyWords tides --dir ${dir}`, 'passed'],
      [`publishSummary tides now --dir ${dir} --loud`, 'passed'],
    ])
    // @ts-expect-error a topic is a string
    call(publishSummary, 3, [], { dir, loud: true })
    // @ts-expect-error the options object comes last, with its required dir
    call(gatherNotes, 'tides', {})
    // @ts-expect-error extra words are a list
    call(publishSummary, 'tides', 'now', { dir, loud: true })
  })

  it('skips on a second call what passed, as the command line does', async () => {
    const runner = createRunner({ rootFolder: dir })
    await runner.run([call(gatherNotes, 'tides', { dir })], { runInProcess: true })
    const again = await runner.run([call(gatherNotes, 'tides', { dir })], { runInProcess: true })
    expect(again.callOutcomes[0]).toMatchObject({ state: 'skipped' })
    expect(again.callOutcomes[0].state === 'skipped' && again.callOutcomes[0].reason).toMatch(
      /^unchanged, passed \d+ s ago$/
    )
  })
})

describe("a repository's own runner", () => {
  it("puts its wrapper around every task's run, with the task's metadata as its own type, tasks in workers", async () => {
    const log: string[] = []
    const report = await exampleRunner(dir, log).run([call(tallyWords, 'tides', { dir })])
    expect(report.allPassed).toBe(true)
    expect(log).toEqual([
      'start gatherNotes',
      'end gatherNotes',
      'start tallyWords (needs the database)',
      'end tallyWords',
    ])
  })

  it('refuses a task whose metadata is not its type, before anything starts', async () => {
    const log: string[] = []
    const report = await exampleRunner(dir, log).run([call(sneakyCount, 'tides', { dir })])
    expect(report.allPassed).toBe(false)
    expect(report.refusalMessages).toEqual([
      'sneakyCount: its metadata is refused: sneakyCount: metadata is { needsDatabase: boolean }, not {"needsDatabase":"yes"}',
    ])
    expect(log).toEqual([])
  })

  it('runs its command line with its own folders and name', async () => {
    const said: string[] = []
    const io = { stdout: (text: string) => said.push(text), stderr: (text: string) => said.push(text) }
    const runner = exampleRunner(dir, [])
    expect(await runner.main(['--plan', 'gatherNotes.ts', 'tides', '--dir', dir], io)).toBe(0)
    expect(said.join('\n')).toContain('1  gatherNotes tides --dir')
    said.length = 0
    expect(await runner.main(['--help'], io)).toBe(0)
    expect(said.join('\n')).toContain('Usage: example [runner flags]')
  })

  it('reads metadata as the repository says', () => {
    expect(readExampleMetadata(undefined, 'x')).toEqual({ needsDatabase: false })
    expect(() => readExampleMetadata('yes', 'x')).toThrow('x: metadata is { needsDatabase: boolean }, not "yes"')
  })
})

describe('the tool is generic (P10)', () => {
  it('imports nothing but Node and its own files', () => {
    const folder = path.resolve(import.meta.dirname, '..', '..', '..', '..', 'tools', 'tasks')
    const files = fs
      .readdirSync(folder, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts'))
    expect(files.length).toBeGreaterThan(10)
    const outside = files.flatMap((file) => {
      const text = fs.readFileSync(path.join(folder, file), 'utf8')
      // Import and export statements (at the start of a line, the last line of one written on several too, so not those
      // a comment shows) and awaited imports
      return [
        ...text.matchAll(/^(?:import|export|\})[^\n]*?\bfrom\s+'([^']+)'|\bawait import\(\s*'([^']+)'\s*\)/gm),
      ]
        .map((match) => match[1] ?? match[2] ?? '')
        .filter((specifier) =>
          specifier.startsWith('.')
            ? !path.resolve(path.dirname(path.join(folder, file)), specifier).startsWith(folder)
            : !specifier.startsWith('node:')
        )
        .map((specifier) => `${file}: ${specifier}`)
    })
    expect(outside).toEqual([])
  })
})
