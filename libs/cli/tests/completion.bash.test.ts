import { AWKWARD_CHOICES } from './helpers/completionApp'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { completionApp } from './helpers/completionApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeProgramDir } from './helpers/makeProgramDir'
import { makeTempDir } from './helpers/makeTempDir'
import { runBashCommand } from '@bemoje/run/runBashCommand'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// Each case is a line, the words that bash cuts it into, which it also does at
// = and :, and the text that a candidate replaces. The last word is the one at
// the cursor
const CASES = {
  subcommands: ['app ', ['app', ''], ''],
  flags: ['app deploy --', ['app', 'deploy', '--'], '--'],
  values: ['app deploy --value ', ['app', 'deploy', '--value', ''], ''],
  rightAfterEquals: ['app deploy --mode=', ['app', 'deploy', '--mode', '='], ''],
  afterEquals: ['app deploy --mode=f', ['app', 'deploy', '--mode', '=', 'f'], 'f'],
  pastEquals: ['app deploy --value a=b --mode ', ['app', 'deploy', '--value', 'a', '=', 'b', '--mode', ''], ''],
  beforeColon: ['app deploy --value x:', ['app', 'deploy', '--value', 'x', ':'], ''],
  quotedWords: ['app "dep"loy --mo', ['app', '"dep"loy', '--mo'], '--mo'],
  asCode: ['app deploy $(echo ran >&2) --mo', ['app', 'deploy', '$(echo ran >&2)', '--mo'], '--mo'],
  nothing: ['app destroy ', ['app', 'destroy', ''], ''],
} as const

type Case = keyof typeof CASES

function quoted(word: string): string {
  return `'${word.replaceAll("'", `'\\''`)}'`
}

function nulSeparated(filepath: string): string[] {
  return fs.readFileSync(filepath, 'utf8').split('\0').slice(0, -1)
}

// bash and the programs that it runs take seconds on a busy machine
describe('completion in bash', { timeout: 60_000 }, () => {
  const root = makeProgramDir('app', upath.join(import.meta.dirname, 'helpers/completionApp.ts'))
  const replies = {} as Record<Case, string[]>

  beforeAll(async () => {
    const tabs = Object.entries(CASES).map(([name, [line, words, replaced]]) => {
      return `COMP_LINE=${quoted(line)}; COMP_WORDS=(${words.map(quoted).join(' ')}); COMP_CWORD=${words.length - 1}
        _app_completion app ${quoted(replaced)}; printf '%s\\0' "\${COMPREPLY[@]}" > ${name}`
    })
    await runBashCommand(
      `cd "$ROOT"; PATH="$PWD/bin:$PATH"; eval "$(app completion print bash)"\n${tabs.join('\n')}`,
      [],
      {
        env: { ROOT: root, HOME: root, BASH_ENV: '' },
      }
    )
    for (const name of Object.keys(CASES) as Case[]) {
      replies[name] = nulSeparated(`${root}/${name}`).filter(Boolean)
    }
  }, 60_000)

  afterAll(() => {
    return removeWhenFree(root)
  })

  it('should complete subcommands, flags and values', () => {
    expect(replies.subcommands).toEqual(['completion', 'deploy', 'destroy'])
    expect(replies.flags).toEqual(['--color', '--help', '--mode', '--value'])
    expect(replies.values).toHaveLength(AWKWARD_CHOICES.length)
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
    const { stdout } = await runBashCommand('eval "$(bin/app completion print bash)"; complete -p app', [], {
      cwd: root,
    })
    expect(stdout).toBe('complete -o default -F _app_completion app')
  })
})

// this stands for the app: it offers the candidate that a file holds, or it
// writes down what it was called with
const FAKE_APP = `#!/bin/sh
case $1 in
  completion) cat "$ROOT/offered" ;;
  *) printf '%s\\0' "$@" >> "$ROOT/ran" ;;
esac
`

// each line is typed, and then Tab and enter are pressed
describe('a candidate on the line of bash', { timeout: 120_000 }, () => {
  const root = makeTempDir()
  fs.mkdirSync(`${root}/bin`)
  fs.mkdirSync(`${root}/cwd`)
  fs.writeFileSync(`${root}/bin/app`, FAKE_APP, { mode: 0o755 })
  fs.writeFileSync(`${root}/app.bash`, completionApp().plugins.completion.script('bash'))

  afterAll(() => {
    return removeWhenFree(root)
  })

  /**
   * Gives what the app was called with after Tab and enter on each line, when the app offers the candidate beside the
   * line.
   */
  async function runAfterTab(tabs: readonly (readonly [typed: string, candidate: string])[]): Promise<string[]> {
    const keys = tabs.map(([typed, candidate]) => {
      return `printf '%s\\t\\n' ${quoted(encodeURIComponent(candidate))} > "$ROOT/offered"\n${typed}\t\n`
    })
    fs.writeFileSync(
      `${root}/keys`,
      `cd "$ROOT/cwd"; PATH="$ROOT/bin:$PATH"; source ../app.bash\n${keys.join('')}`
    )
    fs.writeFileSync(`${root}/ran`, '')
    await runBashCommand('bash --noprofile --norc -i < "$ROOT/keys" > "$ROOT/shown" 2>&1', [], {
      env: { ROOT: root, HOME: root, BASH_ENV: '', TERM: 'dumb', LC_ALL: 'C.UTF-8', HISTFILE: '' },
    })
    return nulSeparated(`${root}/ran`)
  }

  it.each([
    ['no quote', 'app '],
    ['a single quote', "app '"],
    ['a double quote', 'app "'],
  ])('should be read as that one word, after %s', async (_what, typed) => {
    const choices = [...AWKWARD_CHOICES, "'$(touch ran)'", '"$(touch ran)"', '!$(touch ran)']
    const ran = await runAfterTab(
      choices.map((choice) => {
        return [typed, choice] as const
      })
    )
    expect(ran).toEqual(choices)
    expect(fs.readdirSync(`${root}/cwd`)).toEqual([])
  })

  it('should be read as one word where the word typed has a quote that is closed, or not at its start', async () => {
    const choice = "d'\n$(touch ran)"
    // in the third line, the cursor is moved back into the quotes
    const typed = ["app 'd'", 'app "d"', `app ''\u0002d`, "app d'", 'app d"', 'app \\d']
    const ran = await runAfterTab(
      typed.map((line) => {
        return [line, choice] as const
      })
    )
    expect(ran).toEqual(
      typed.map(() => {
        return choice
      })
    )
    expect(fs.readdirSync(`${root}/cwd`)).toEqual([])
  })

  it('should keep what is before it in the word', async () => {
    const choices = ['a=b', 'x:y', 'me@home']
    expect(
      await runAfterTab([
        ['app a=', 'a=b'],
        ['app x:', 'x:y'],
        ['app me@', 'me@home'],
      ])
    ).toEqual(choices)
  })
})
