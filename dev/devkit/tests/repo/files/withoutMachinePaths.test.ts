import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { withoutMachinePaths } from '../../../src/repo/files/withoutMachinePaths'

const ROOT = String.raw`C:\Users\ann\repos\mono`
const HOME = String.raw`C:\Users\ann`

const shown = (text: string) => {
  return withoutMachinePaths(text, ROOT, HOME)
}

describe(withoutMachinePaths.name, () => {
  it.each([
    [String.raw`log in: C:\Users\ann\AppData\npm-cache\x.log`, String.raw`log in: ~\AppData\npm-cache\x.log`],
    [String.raw`cwd C:\Users\ann, gone`, 'cwd ~, gone'],
    [String.raw`C:\\Users\\ann\\notes`, String.raw`~\\notes`],
    ['open /c/Users/ann/.npmrc', 'open ~/.npmrc'],
  ])('should show the home directory as ~ in %s', (text, expected) => {
    expect(shown(text)).toBe(expected)
  })

  it.each([
    [String.raw`C:\Users\bo\secret\a.ts`, String.raw`~\secret\a.ts`],
    [String.raw`C:\Users\Bo Berg\secret\a.ts`, String.raw`~\secret\a.ts`],
    ['/home/bo', '~'],
    [String.raw`\\nas\share\Users\bo\a.ts`, String.raw`~\a.ts`],
  ])("should name no other user's directory in %s", (text, expected) => {
    expect(shown(text)).toBe(expected)
  })

  it.each([
    [String.raw`D:\work\acme\a.ts(1,2)`, '.../a.ts(1,2)'],
    ['cannot find d:/tools/acme/', 'cannot find .../acme'],
    [String.raw`C:\Users\ann\repos\mono-old\a.ts`, String.raw`~\repos\mono-old\a.ts`],
  ])('should keep the last name of the drive path in %s', (text, expected) => {
    expect(shown(text)).toBe(expected)
  })

  it.each([
    [String.raw`open '\\nas\team\acme\a.ts'`, "open '.../a.ts'"],
    ['file://nas/team/a.ts', '.../a.ts'],
  ])('should keep the last name of the UNC path in %s', (text, expected) => {
    expect(shown(text)).toBe(expected)
  })

  it.each([
    ["open '/var/lib/acme/a.json'", "open '.../a.json'"],
    ['at run (/usr/lib/node/a.js:1:2)', 'at run (.../a.js:1:2)'],
    ['path:/opt/acme/bin', 'path:.../bin'],
    ['file:///opt/acme/a.js', '.../a.js'],
  ])('should keep the last name of the POSIX path in %s', (text, expected) => {
    expect(shown(text)).toBe(expected)
  })

  it.each([
    [String.raw`cannot read C:\Users\ann\repos\mono\dev\a.ts`, String.raw`cannot read dev\a.ts`],
    ['cannot read c:/users/ann/repos/mono/dev/a.ts', 'cannot read dev/a.ts'],
    ['file:///C:/Users/ann/repos/mono/dev/a.ts:3', 'dev/a.ts:3'],
    [String.raw`cwd C:\Users\ann\repos\mono`, 'cwd .'],
  ])('should show a path inside the checkout from its root in %s', (text, expected) => {
    expect(shown(text)).toBe(expected)
  })

  it.each([
    'devkit failed, and said nothing',
    'request to http://127.0.0.1:9/linkedin-resume failed, at node:internal/process/task_queues:91:21',
    'see https://example.com/a/b and dev/devkit/src/main.ts, or ../x.ts and ./y/z.ts',
    'and/or 1 / 2 in /tmp',
    '<lib>/src/*/** !<lib>/src/types/* <workspace>/tests/**',
  ])('should leave a text with no path of the machine as it is: %s', (text) => {
    expect(shown(text)).toBe(text)
  })

  it('should change every path of a text', () => {
    const text = [
      String.raw`copy C:\Users\ann\repos\mono\a.ts to D:\out\a.ts and /srv/in/b.ts`,
      String.raw`log: C:\Users\ann\x.log`,
    ].join('\n')

    expect(shown(text)).toBe(['copy a.ts to .../a.ts and .../b.ts', String.raw`log: ~\x.log`].join('\n'))
  })

  it.each([
    [
      String.raw`at x (C:\Program Files\nodejs\node_modules\npm\lib\index.js:130:14)`,
      'at x (.../index.js:130:14)',
    ],
    [String.raw`open "D:\My Projects\Acme Corp (old)\a b.ts"`, 'open ".../a b.ts"'],
    ['open /Volumes/My Disk/acme/a.ts failed', 'open .../a.ts failed'],
  ])('should name no directory of a path with spaces in %s', (text, expected) => {
    expect(shown(text)).toBe(expected)
  })
})
