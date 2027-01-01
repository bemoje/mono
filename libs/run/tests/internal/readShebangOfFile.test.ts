import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { readShebangOfFile } from '../../src/internal/readShebangOfFile'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'read-shebang-'))
let count = 0
const shebangOf = (content: string | Buffer) => {
  const file = path.join(base, `file-${count++}`)
  fs.writeFileSync(file, content)
  return readShebangOfFile(file)
}

describe(readShebangOfFile.name, () => {
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should read the interpreter by its base name, and the arguments the shebang gives it', () => {
    expect(shebangOf('#!/usr/bin/env node\nconsole.log(1)')).toEqual({
      interpreter: 'node',
      interpreterArguments: [],
    })
    expect(shebangOf('#!/usr/bin/node\r\n')).toEqual({ interpreter: 'node', interpreterArguments: [] })
    expect(shebangOf('#! /bin/bash -e -u')).toEqual({ interpreter: 'bash', interpreterArguments: ['-e', '-u'] })
    expect(shebangOf('#!/usr/bin/env -S deno run  -A\n')).toEqual({
      interpreter: 'deno',
      interpreterArguments: ['run', '-A'],
    })
    expect(shebangOf('#!/usr/bin/env --split-string node --no-warnings')).toEqual({
      interpreter: 'node',
      interpreterArguments: ['--no-warnings'],
    })
    expect(shebangOf('#!/usr/bin/env /opt/bin/python3 -u')).toEqual({
      interpreter: 'python3',
      interpreterArguments: ['-u'],
    })
    expect(shebangOf('#!C:\\tools\\tool.exe')).toEqual({ interpreter: 'tool.exe', interpreterArguments: [] })
  })

  it('should be undefined for a file with no shebang, or one that names nothing', () => {
    expect(shebangOf('console.log(1)\n')).toBeUndefined()
    expect(shebangOf(' #!/bin/sh')).toBeUndefined()
    expect(shebangOf('')).toBeUndefined()
    expect(shebangOf(Buffer.from([0x4d, 0x5a, 0x90, 0x00]))).toBeUndefined()
    expect(shebangOf('#!\n')).toBeUndefined()
    expect(shebangOf('#!/usr/bin/env\n')).toBeUndefined()
    expect(shebangOf('#!/usr/bin/env -S\n')).toBeUndefined()
  })
})
