import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { runBin } from '../runBin'
import upath from 'upath'

// A repo with installed packages, each with a bin that writes the arguments it gets and the folder it runs in
const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'run-bin-')))
const report = 'process.stdout.write(JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd() }))'
const install = (name: string, bin: Record<string, string>, files: Record<string, string>, mode?: number) => {
  const dir = upath.join(root, 'node_modules', name)
  fs.outputJsonSync(upath.join(dir, 'package.json'), { name, bin })
  for (const [file, content] of Object.entries(files)) {
    fs.outputFileSync(upath.join(dir, file), content, { mode })
  }
}
install('js-bin', { 'js-bin': 'cli.js' }, { 'cli.js': report })
install('shebang-bin', { 'shebang-bin': 'bin/cli' }, { 'bin/cli': `#!/usr/bin/env node\n${report}` })
// A bin that is no node script: the program itself is started. A script of the system's shell here, as an executable
// of the platform would be.
const script = upath.join(root, 'native.cjs')
fs.writeFileSync(script, report)
if (process.platform === 'win32') {
  install(
    'native-bin',
    { 'native-bin': 'native.cmd' },
    { 'native.cmd': `@"${process.execPath}" "${script}" %*\r\n` }
  )
} else {
  install(
    'native-bin',
    { 'native-bin': 'native' },
    { native: `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n` },
    0o755
  )
}
const nested = upath.join(root, 'libs', 'x')
fs.ensureDirSync(nested)

describe(runBin.name, () => {
  afterAll(() => fs.removeSync(root))

  const reported = async (name: string, args: string[]) => {
    const result = await runBin(name, args, { cwd: nested })
    expect(result.exitCode).toBe(0)
    return JSON.parse(result.stdout) as { args: string[]; cwd: string }
  }
  const args = ['with space', 'with "quotes"', 'a&b|c', '50%']

  it('should run a bin that is a JavaScript file with node, found from the folder it runs in up, each argument as it is', async () => {
    const { args: got, cwd } = await reported('js-bin', args)
    expect(got).toEqual(args)
    expect(upath.normalize(cwd).toLowerCase()).toBe(nested.toLowerCase())
  })

  it('should run a bin without an extension whose first line is a shebang of node with node', async () => {
    expect((await reported('shebang-bin', args)).args).toEqual(args)
  })

  it('should start a bin that is no node script as the program itself', async () => {
    expect((await reported('native-bin', ['one', 'two words'])).args).toEqual(['one', 'two words'])
  })

  it('should run the bin of the given name, and reject when the package is not installed', async () => {
    const result = await runBin('js-bin', [], { cwd: root, bin: 'js-bin' })
    expect(JSON.parse(result.stdout).args).toEqual([])
    await expect(runBin('not-installed', [], { cwd: nested })).rejects.toThrow('The package not-installed is not')
  })
})
