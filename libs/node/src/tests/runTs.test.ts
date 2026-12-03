import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { runTs } from '../runTs'

// tsx starts slowly while the other test files run: each test here starts it
describe(runTs.name, { timeout: 30_000 }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runTs-'))
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }))

  it('should run a TypeScript file with tsx, with its arguments', async () => {
    const file = path.join(dir, 'typed.ts')
    fs.writeFileSync(file, 'const args: string[] = process.argv.slice(2)\nconsole.log(JSON.stringify(args))\n')
    const { stdout, exitCode } = await runTs(file, ['a b', '%x%'])
    expect(exitCode).toBe(0)
    expect(JSON.parse(stdout)).toEqual(['a b', '%x%'])
  })

  it('should take the options of runProgram', async () => {
    const file = path.join(dir, 'fail.ts')
    fs.writeFileSync(file, 'process.exitCode = 6 as number\n')
    await expect(runTs(file, [], { cwd: process.cwd(), throwOnFailure: true })).rejects.toThrow('exit code 6')
  })

  it('should say so when tsx is not installed where it runs', async () => {
    const running = runTs(path.join(dir, 'typed.ts'), [], { cwd: dir })
    await expect(running).rejects.toThrow(
      `runTs needs the package tsx, which is not installed in ${path.resolve(dir)}`
    )
  })
})
