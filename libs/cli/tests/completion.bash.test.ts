import { AWKWARD_CHOICES } from './helpers/completionApp'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeProgramDir } from './helpers/makeProgramDir'
import { runBashCommand } from '@bemoje/run/runBashCommand'
import upath from 'upath'

// Tab on a line: its words as bash cuts them, which is also at = and :, the
// last the one at the cursor
const CASES = {
  subcommands: ['app ', ['app', '']],
  flags: ['app deploy --', ['app', 'deploy', '--']],
  values: ['app deploy --value ', ['app', 'deploy', '--value', '']],
  singleQuoted: ["app deploy --value '", ['app', 'deploy', '--value', "'"]],
  doubleQuoted: ['app deploy --value "', ['app', 'deploy', '--value', '"']],
  rightAfterEquals: ['app deploy --mode=', ['app', 'deploy', '--mode', '=']],
  afterEquals: ['app deploy --mode=f', ['app', 'deploy', '--mode', '=', 'f']],
  pastEquals: ['app deploy --value a=b --mode ', ['app', 'deploy', '--value', 'a', '=', 'b', '--mode', '']],
  beforeColon: ['app deploy --value x:', ['app', 'deploy', '--value', 'x', ':']],
  quotedWords: ['app "dep"loy --mo', ['app', '"dep"loy', '--mo']],
  asCode: ['app deploy $(echo ran >&2) --mo', ['app', 'deploy', '$(echo ran >&2)', '--mo']],
  nothing: ['app destroy ', ['app', 'destroy', '']],
} as const

type Case = keyof typeof CASES

// bash and what it runs take seconds when the machine is busy
describe('completion in bash', { timeout: 60_000 }, () => {
  const root = makeProgramDir('app', upath.join(import.meta.dirname, 'helpers/completionApp.ts'))
  const replies = {} as Record<Case, string[]>
  let readBack: string[] = []

  beforeAll(async () => {
    const quoted = (word: string) => {
      return `'${word.replaceAll("'", `'\\''`)}'`
    }
    const tabs = Object.entries(CASES).map(([name, [line, words]]) => {
      return `COMP_LINE=${quoted(line)}; COMP_WORDS=(${words.map(quoted).join(' ')}); COMP_CWORD=${words.length - 1}
        _app_completion; printf '%s\\0' "\${COMPREPLY[@]}" > ${name}`
    })
    // Read back what Tab put on the line, as bash does on enter: here, and only here, is a candidate run as code
    const reading = [
      ['values', '$reply'],
      ['singleQuoted', "'$reply'"],
      ['doubleQuoted', '"$reply"'],
    ].map(([name, word]) => {
      return `while IFS= read -r -d '' reply; do eval "set -- ${word.replaceAll('"', '\\"')}"; printf '%s\\0' "$#:$1"; done < ${name} > ${name}.read`
    })
    await runBashCommand(
      `cd "$ROOT"; PATH="$PWD/bin:$PATH"; eval "$(app completion bash)"\n${[...tabs, ...reading].join('\n')}`,
      [],
      { env: { ROOT: root, HOME: root, BASH_ENV: '' } }
    )
    for (const name of Object.keys(CASES) as Case[]) {
      replies[name] = nulSeparated(`${root}/${name}`).filter(Boolean)
    }
    readBack = ['values', 'singleQuoted', 'doubleQuoted'].flatMap((name) => {
      return [JSON.stringify(nulSeparated(`${root}/${name}.read`))]
    })
  }, 60_000)

  afterAll(() => {
    return fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 })
  })

  function nulSeparated(filepath: string): string[] {
    return fs.readFileSync(filepath, 'utf8').split('\0').slice(0, -1)
  }

  it('should complete subcommands, flags and values', () => {
    expect(replies.subcommands).toEqual(['completion', 'deploy', 'destroy'])
    expect(replies.flags).toEqual(['--color', '--help', '--mode', '--value'])
    expect(replies.values).toHaveLength(AWKWARD_CHOICES.length)
  })

  it('should put each choice on the line so that it is read as that one word, quoted or not', () => {
    const expected = JSON.stringify(
      AWKWARD_CHOICES.map((choice) => {
        return `1:${choice}`
      })
    )
    expect(readBack).toEqual([expected, expected, expected])
  })

  it('should replace only what is after the last = or : of a word', () => {
    expect(replies.rightAfterEquals).toEqual(['fast', 'safe'])
    expect(replies.afterEquals).toEqual(['fast'])
    expect(replies.pastEquals).toEqual(['fast', 'safe'])
    expect(replies.beforeColon).toEqual(['y'])
  })

  it('should hand the words to the app as arguments, as bash reads them', () => {
    expect(replies.quotedWords).toEqual(['--mode'])
    expect(replies.asCode).toEqual(['--mode'])
  })

  it('should leave bash to complete the files when there is no candidate', async () => {
    expect(replies.nothing).toEqual([])
    const { stdout } = await runBashCommand('eval "$(bin/app completion bash)"; complete -p app', [], {
      cwd: root,
    })
    expect(stdout).toBe('complete -o default -F _app_completion app')
  })
})
