import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import endChildTreeWhenThisProcessExits from '../internal/endChildTreeWhenThisProcessExits'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import platform from '../internal/platform'
import { run } from '../run'
import { vi } from 'vitest'

vi.mock('../internal/endChildTreeWhenThisProcessExits', async (importOriginal) => {
  const original = await importOriginal<typeof import('../internal/endChildTreeWhenThisProcessExits')>()
  return { default: vi.fn(original.default) }
})

const isWindows = process.platform === 'win32'
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'run-')))
const write = (file: string, content: string, mode?: number) => {
  fs.mkdirSync(path.dirname(path.join(base, file)), { recursive: true })
  fs.writeFileSync(path.join(base, file), content, { mode })
  return path.join(base, file)
}
// Each fixture writes what it got: its arguments, and the node flags it runs with
const report = 'console.log(JSON.stringify({ args: process.argv.slice(2), execArgv: process.execArgv }))'
const reported = (stdout: string) =>
  JSON.parse(stdout.trim().split('\n').at(-1)!) as { args: string[]; execArgv: string[] }

const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
const waitUntilGone = async (pids: number[]) => {
  for (let tries = 0; pids.some(isAlive) && tries < 100; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  const alive = pids.filter(isAlive)
  alive.forEach((pid) => process.kill(pid))
  return alive
}
/** A script that starts a node child that waits a minute and holds the output, and prints the ids of both. */
const startsGrandchild = (detached = false) =>
  [
    'const cp = require("child_process")',
    `const grandchild = cp.spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], { stdio: ["ignore", "inherit", "inherit"], detached: ${detached}, windowsHide: true })`,
    'console.log(process.pid, grandchild.pid)',
  ].join('\n')
const firstLineOf = (stdout: NodeJS.ReadableStream) =>
  new Promise<number[]>((resolve) =>
    stdout.once('data', (data) => resolve(String(data).trim().split(' ').map(Number)))
  )

describe(run.name, () => {
  afterEach(() => vi.restoreAllMocks())
  afterAll(() => fs.rmSync(base, { recursive: true, force: true }))

  describe('targets', () => {
    it('should start a program as execa does, and give execa result', async () => {
      const { stdout, exitCode } = await run(process.execPath, [write('program.cjs', report), 'a b', '%x%'])
      expect(exitCode).toBe(0)
      expect(reported(stdout).args).toEqual(['a b', '%x%'])
    })

    it('should run a node file without the node flags of this process, unless given', async () => {
      const file = write('report.cjs', report)
      expect(reported((await run({ node: file }, ['x'])).stdout)).toEqual({ args: ['x'], execArgv: [] })
      const flagged = await run({ node: file }, [], { nodeOptions: ['--no-warnings'] })
      expect(reported(flagged.stdout).execArgv).toEqual(['--no-warnings'])
    })

    it('should run a TypeScript file with tsx', { timeout: 30_000 }, async () => {
      const file = write(
        'typed.ts',
        `const typed: string[] = process.argv.slice(2)\nconsole.log(JSON.stringify({ args: typed }))\n`
      )
      expect(reported((await run({ ts: file }, ['a b'])).stdout).args).toEqual(['a b'])
    })

    it('should run the bin of an installed package: a node script by node, a native one itself', async () => {
      const cwd = path.join(base, 'bins')
      write('bins/node_modules/js-bin/package.json', '{ "bin": "cli.js" }')
      write('bins/node_modules/js-bin/cli.js', report)
      write('bins/node_modules/shebang-bin/package.json', '{ "bin": { "sb": "bin/cli" } }')
      write('bins/node_modules/shebang-bin/bin/cli', `#!/usr/bin/env node\n${report}`)
      const script = write('bins/native.cjs', report)
      if (isWindows) {
        write('bins/node_modules/native-bin/package.json', '{ "bin": "native.cmd" }')
        write('bins/node_modules/native-bin/native.cmd', `@"${process.execPath}" "${script}" %*\r\n`)
      } else {
        write('bins/node_modules/native-bin/package.json', '{ "bin": "native" }')
        write(
          'bins/node_modules/native-bin/native',
          `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`,
          0o755
        )
      }
      const args = ['with space', 'with "quotes"', 'a&b|c', '50%']
      expect(reported((await run({ bin: 'js-bin' }, args, { cwd })).stdout)).toEqual({ args, execArgv: [] })
      expect(reported((await run({ bin: 'sb', of: 'shebang-bin' }, args, { cwd })).stdout).args).toEqual(args)
      expect(reported((await run({ bin: 'native-bin' }, args, { cwd })).stdout).args).toEqual(args)
    })

    it(
      'should run a script, and a package that is not installed, by the package manager of the repo',
      { timeout: 60_000 },
      async () => {
        const cwd = path.join(base, 'npm-repo')
        write('npm-repo/package-lock.json', '{}')
        write('npm-repo/report.cjs', report)
        write(
          'npm-repo/package.json',
          JSON.stringify({ name: 'npm-repo', scripts: { report: 'node report.cjs' } })
        )
        write('local-tool/package.json', JSON.stringify({ name: 'local-tool', version: '1.0.0', bin: 'cli.js' }))
        write('local-tool/cli.js', `#!/usr/bin/env node\n${report}`)
        expect(reported((await run({ script: 'report' }, ['--flag'], { cwd })).stdout).args).toEqual(['--flag'])
        const dlx = await run({ dlx: path.join(base, 'local-tool'), bin: 'local-tool' }, ['a b'], { cwd })
        expect(reported(dlx.stdout).args).toEqual(['a b'])
      }
    )

    it('should run a command line by the shell', async () => {
      expect((await run({ shell: 'echo hello' })).stdout.trim()).toBe('hello')
    })
  })

  describe('defaults that differ from execa', () => {
    it('should give the child nothing to read unless asked, and what is asked', async () => {
      const reads =
        'let read = ""; process.stdin.on("data", (d) => (read += d)).on("end", () => console.log(`end ${read}`))'
      expect((await run(process.execPath, ['-e', reads])).stdout).toBe('end ')
      expect((await run(process.execPath, ['-e', reads], { input: 'typed' })).stdout).toBe('end typed')
    })

    it('should leave Ctrl+C to a child that reads the terminal until it has ended', async () => {
      const listeners = process.listenerCount('SIGINT')
      const subprocess = run(process.execPath, ['-e', ''], { stdin: 'inherit' })
      expect(process.listenerCount('SIGINT')).toBe(listeners + 1)
      await subprocess
      expect(process.listenerCount('SIGINT')).toBe(listeners)
    })
  })

  describe('ending every process the child started', () => {
    it('should end them when the child is canceled', { timeout: 30_000 }, async () => {
      const controller = new AbortController()
      const subprocess = run(process.execPath, ['-e', `${startsGrandchild()}\nsetTimeout(() => {}, 60000)`], {
        cancelSignal: controller.signal,
        reject: false,
      })
      const pids = await firstLineOf(subprocess.stdout)
      controller.abort()
      expect((await subprocess).isCanceled).toBe(true)
      expect(await waitUntilGone(pids)).toEqual([])
    })

    it(
      'should end what the child left running when it is canceled or times out after it exited',
      { timeout: 30_000 },
      async () => {
        const exitsEarly = `${startsGrandchild(true)}\nsetTimeout(() => process.exit(0), 300)`
        const controller = new AbortController()
        const canceled = run(process.execPath, ['-e', exitsEarly], {
          cancelSignal: controller.signal,
          reject: false,
        })
        const timedOut = run(process.execPath, ['-e', exitsEarly], { timeout: 1500, reject: false })
        const pids = (await Promise.all([firstLineOf(canceled.stdout), firstLineOf(timedOut.stdout)])).flat()
        await new Promise((resolve) => setTimeout(resolve, 1000))
        controller.abort()
        await Promise.all([canceled, timedOut])
        expect(await waitUntilGone(pids)).toEqual([])
      }
    )

    it('should end them when this process exits', { timeout: 40_000 }, async () => {
      const parent = write(
        'parent.mts',
        [
          `import { run } from ${JSON.stringify(new URL('../run.ts', import.meta.url).href)}`,
          `const subprocess = run(process.execPath, ['-e', ${JSON.stringify(`${startsGrandchild()}\nsetTimeout(() => {}, 60000)`)}])`,
          'subprocess.stdout.once("data", (data) => {',
          '  console.log(String(data).trim())',
          '  process.exit(0)',
          '})',
        ].join('\n')
      )
      const { stdout } = await run({ ts: parent }, [], { timeout: 30_000 })
      const pids = stdout.trim().split(' ').map(Number)
      expect(pids).toHaveLength(2)
      expect(await waitUntilGone(pids)).toEqual([])
    })

    it('should leave a child alone when this process exits that is detached or whose cleanup is off', async () => {
      vi.mocked(endChildTreeWhenThisProcessExits).mockClear()
      await Promise.all([
        run(process.execPath, ['-e', ''], { detached: true }),
        run(process.execPath, ['-e', ''], { cleanup: false }),
      ])
      expect(endChildTreeWhenThisProcessExits).not.toHaveBeenCalled()
    })

    it('should leave it to execa elsewhere', async () => {
      vi.spyOn(platform, 'isWindows').mockReturnValue(false)
      vi.mocked(endChildTreeWhenThisProcessExits).mockClear()
      await run(process.execPath, ['-e', ''])
      expect(endChildTreeWhenThisProcessExits).not.toHaveBeenCalled()
    })
  })
})
