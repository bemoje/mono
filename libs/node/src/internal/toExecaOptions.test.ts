import MAX_OUTPUT_LENGTH from './MAX_OUTPUT_LENGTH'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import toExecaOptions from './toExecaOptions'

describe(toExecaOptions.name, () => {
  it('should capture the output by default, read nothing, and start hidden', () => {
    expect(toExecaOptions({}, true)).toEqual({
      cwd: undefined,
      env: undefined,
      stdin: 'ignore',
      stdout: 'pipe',
      stderr: 'pipe',
      all: true,
      encoding: 'utf8',
      stripFinalNewline: false,
      maxBuffer: MAX_OUTPUT_LENGTH,
      reject: false,
      windowsHide: true,
      detached: false,
      killDescendants: false,
      cleanup: false,
      forceKillAfterDelay: 5000,
    })
  })

  it('should leave ending the tree to execa only where it does not start a process to do it', () => {
    expect(toExecaOptions({}, false)).toMatchObject({ killDescendants: true, cleanup: true })
    expect(toExecaOptions({ stdio: 'inherit' }, false)).toMatchObject({ killDescendants: false, cleanup: true })
    expect(toExecaOptions({ stdio: 'inherit' }, true)).toMatchObject({ killDescendants: false, cleanup: false })
  })

  it('should pass the output on, or drop it, as asked, and still start hidden', () => {
    for (const stdio of ['inherit', 'ignore'] as const) {
      for (const detached of [false, true]) {
        expect(toExecaOptions({ stdio, detached }, true)).toMatchObject({
          stdin: stdio,
          stdout: stdio,
          stderr: stdio,
          all: false,
          detached,
          windowsHide: true,
        })
      }
    }
  })

  it('should give the input in place of the setting of stdin', () => {
    const options = toExecaOptions({ input: 'x', graceMs: 100 }, true)
    expect(options).toMatchObject({ input: 'x', forceKillAfterDelay: 100 })
    expect(options).not.toHaveProperty('stdin')
  })

  it('should tell each line without its line break, and pass it on as it is', () => {
    const lines: string[] = []
    const options = toExecaOptions({ onLine: (line, stream) => lines.push(`${stream}: ${line}`) }, true)
    const [{ transform }] = options.stdout as unknown as [{ transform: (line: string) => Iterable<string> }]
    const [errTransform] = options.stderr as unknown as [{ transform: (line: string) => Iterable<string> }]
    expect([...transform('a\r\n'), ...transform('b'), ...errTransform.transform('c\n')]).toEqual([
      'a\r\n',
      'b',
      'c\n',
    ])
    expect(lines).toEqual(['stdout: a', 'stdout: b', 'stderr: c'])
  })
})
