import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { runNode } from '../runNode'

describe(runNode.name, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runNode-'))
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }))

  it('should run a file of each kind of module with the node of this process, and its arguments', async () => {
    const code = 'console.log(JSON.stringify([typeof require, process.argv.slice(2), process.execPath]))'
    const kinds: string[] = []
    // A bin file of a package can have no extension: node reads it as CommonJS
    for (const name of ['esm.mjs', 'cjs.cjs', 'bin']) {
      fs.writeFileSync(path.join(dir, name), code)
      const { stdout, exitCode } = await runNode(path.join(dir, name), ['a b', 'c'])
      expect(exitCode).toBe(0)
      const [kind, args, execPath] = JSON.parse(stdout) as [string, string[], string]
      kinds.push(kind)
      expect(args).toEqual(['a b', 'c'])
      expect(execPath).toBe(process.execPath)
    }
    expect(kinds).toEqual(['undefined', 'function', 'function'])
  })

  it('should take the options of runProgram', async () => {
    fs.writeFileSync(path.join(dir, 'fail.mjs'), 'process.exitCode = 5')
    await expect(runNode(path.join(dir, 'fail.mjs'), [], { throwOnFailure: true })).rejects.toThrow('exit code 5')
    expect((await runNode(path.join(dir, 'fail.mjs'))).exitCode).toBe(5)
  })
})
