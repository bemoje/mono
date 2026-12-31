import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noCodeNamesInComments } from '../src/noCodeNamesInComments'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const lines = (...text: string[]) => {
  return text.join('\n')
}
const error = (names: string, line = 1) => {
  return { messageId: 'names-code', data: { names }, line } as const
}
const letsStand = (what: string, comments: string[]) => {
  return comments.map((comment) => {
    return { name: `${what}: ${comment}`, code: `${comment}\nexport const x = 1` }
  })
}
const OWN_NAMES: Readonly<{ directories: string[]; scope: string }> = {
  directories: ['dev', '.out'],
  scope: '@acme',
}
const OWN_COMMANDS: Readonly<{ commands: string[] }> = { commands: ['ac', 'yarn test'] }
const refuses = (what: string, namesByComment: Record<string, string>) => {
  return Object.entries(namesByComment).map(([comment, names]) => {
    return { name: `${what}: ${comment}`, code: `${comment}\nexport const x = 1`, errors: [error(names)] }
  })
}

new RuleTester({ linterOptions: { reportUnusedDisableDirectives: false } }).run(
  'no-code-names-in-comments',
  noCodeNamesInComments,
  {
    valid: [
      ...letsStand('a keyword, a built-in and a member of one', [
        '// `const`, `string`, `readonly`, `get`',
        '// `Map`, `new Map()`, `Object.keys(x)`, `process.cwd()`, `import.meta.url`, `import(x)`',
        '// ArrayBuffer, Object.fromEntries, structuredClone(), import()',
      ]),
      ...letsStand('a literal, an expression and a command in backticks', [
        "// `'fooBar'`, `15_000`, `[fooBar]`, `{ fooBar: 1 }`, `/fooBar/`",
        '// `a + fooBar`, `!fooBar`, `fooBar ? 1 : 2`',
        '// `yarn dk fooBar`, `--fooBar`, `foo-bar`',
        '// ``a ` fooBar``',
      ]),
      {
        name: 'a fenced block',
        code: lines('/**', ' * ```ts', ' * fooBar()', ' *', ' * bazQux()', ' * ```', ' */'),
      },
      ...letsStand('a web address and an email address', [
        '// https://example.com/src/fooBar.ts, www.example.com/fooBar, fooBar@example.com',
        '/** {@link https://example.com/fooBar the text} */',
        '/** @see https://example.com/fooBar */',
      ]),
      ...letsStand('a path outside the project and a pattern of files', [
        String.raw`// /etc/fooBar.conf, C:\Windows\cmd.exe, ~/.fooBar/x.json`,
        '// node_modules/fooBar/index.js, @scope/fooBar/x, node:fs/promises, `node:util`',
        '// *.ts, **/*.test.ts, `*.json`, ..',
      ]),
      ...letsStand('a file extension', ['// .ts, .d.ts, `.ts`, `.iterable`']),
      ...letsStand('a version and a time', ['// 1.2.3, v1.x, 22.x, 12:30:45, 10:30']),
      ...letsStand('two words with a slash between', ['// and/or, 1/2, read/write']),
      ...letsStand('an abbreviation, a unit, a domain and an order of growth', [
        '// e.g. this, i.e. that, 5 MiB, 3 kB, 2 kHz, example.com, O(n), f(x)',
      ]),
      ...letsStand('a plural', ['// package(s), box(es), URLs, IDs']),
      ...letsStand('a generator keyword in backticks', ['// `yield*`, `function*`']),
      ...letsStand('a computed member', ['// `rows[0]`, `table.rows[0]`']),
      ...letsStand('a sign alone, a shell variable, a word in brackets and a placeholder', [
        '// `$`, `_`, `$HOME`, `(none)`, `Q<n>`, `cd <path>`',
      ]),
      ...letsStand('an error and a signal of the system', ['// ENOENT, `ENOENT`, `EPERM`, `SIGINT`']),
      {
        name: 'the link to the example',
        code: lines('/**', ' * One.', ' *', ' * @see {@link example}', ' */', 'export const x = 1'),
      },
      {
        name: 'the name after a tag of a parameter',
        code: lines(
          '/**',
          ' * @param fooBar - One.',
          ' * @param {string} [bazQux] - Two.',
          ' * @template TItem - Three.',
          ' */',
          'export function f(fooBar, bazQux) {}'
        ),
      },
      {
        name: 'an example of a TSDoc',
        code: lines('/**', ' * One.', ' * @example', ' * fooBar()', ' * src/x.ts', ' */'),
      },
      {
        name: 'what a tool reads of a directive',
        code: lines('/// <reference types="fooBar" />', '// @reads src/x.ts', '// @ts-expect-error'),
      },
      {
        name: 'a parameter and a type parameter of a function',
        code: lines(
          '/** `a`, `b`, `c`, `d`, `e`, `T` */',
          'export function f<T>(a, { x: b }, [, c], d = 1, ...e) {}'
        ),
      },
      {
        name: 'a parameter of a function in a constant, also of one it returns and of one it is passed in',
        code: lines(
          '/** `a`, `b` */',
          'export const f = (a) => (b) => 1',
          '/** `c` */',
          'export const g = memo(function (c) {})'
        ),
      },
      {
        name: 'a parameter of a type of a function, also in a type argument and in a union',
        code: lines(
          '/** `a`, `T` */',
          'export type F<T> = (a: 1) => T',
          '/** `b`, `c` */',
          'export type G = Promise<(b: 1) => 1> | ((c: 1) => 1)'
        ),
      },
      {
        name: 'the key of a mapped type and of an index signature',
        code: lines(
          '/** `K` */',
          'export type M = { [K in Names]: 1 }',
          'export type I = {',
          '  /** `id` */',
          '  [id: string]: 1',
          '}'
        ),
      },
      {
        name: 'the parameters beside a parameter',
        code: lines('export function f(', '  a,', '  /** Before `a`. */', '  b', ') {}'),
      },
      {
        name: 'the parameters of the constructor on a property of it, and the type parameter of the class on a member',
        code: lines(
          'export class A<T> {',
          '  constructor(',
          '    a: 1,',
          '    /** After `a`. */',
          '    private b: 1',
          '  ) {}',
          '  /** A `T` by its `key`. */',
          '  get(key: 1) {}',
          '}'
        ),
      },
      {
        name: 'a name of the option allow, in any form',
        code: '// TypeScript, package.json, libs/, `vi.mock(x)`',
        options: [{ allow: ['TypeScript', 'package.json', 'libs', 'vi.mock'] }],
      },
      ...letsStand('a path of the project that does not show by its shape, with no option', [
        '// dev/app, .out, @acme/core/parse',
      ]),
      ...letsStand('what only holds a name of the option directories or scope', [
        '// origin/dev, dev, `/dev/null`, devs/app, .output, Node.js',
        '// @acme, @acme/, @acmes/core/parse, acme/core/parse',
      ]).map((test) => {
        return { ...test, options: [{ allow: ['Node.js'], ...OWN_NAMES }] as const }
      }),
      {
        name: 'a name of the option allow that the option directories takes',
        code: '// .out, dev/app',
        options: [{ allow: ['.out', 'dev/app'], ...OWN_NAMES }],
      },
      ...letsStand('a command with no option that lists it', ['// `ac build`, `yarn test`']),
      ...letsStand('what only holds the words of a command, or says them outside backticks', [
        '// `acme build`, `yarn tests`, `yarn install`, `run yarn test`',
        '// ac, yarn test',
      ]).map((test) => {
        return { ...test, options: [OWN_COMMANDS] as const }
      }),
      {
        name: 'a command of the option commands that the option allow takes',
        code: '// `yarn test`',
        options: [{ allow: ['yarn test'], ...OWN_COMMANDS }],
      },
    ],

    invalid: [
      ...refuses('a name in backticks', {
        '// `keys`': 'keys',
        '// `cd`, `Read`': 'cd, Read',
        '// `a.b.c`': 'a.b.c',
        '// `a?.b`, `a!.c`': 'a.b, a.c',
        '// `read(path, 1)`': 'read',
        '// `new Cache(1)`': 'Cache',
        '// `await run()`': 'run',
        '// ``keys``': 'keys',
      }),
      ...refuses('a word shaped like a name', {
        '// getKeys': 'getKeys',
        '// LruMap.': 'LruMap',
        '// MAX_AGE': 'MAX_AGE',
        '// a.b': 'a.b',
        '// name()': 'name',
      }),
      ...refuses('a word with capitals before a word', { '// ICommand, URLParser': 'ICommand, URLParser' }),
      ...refuses('the path of a file and of a directory, and the name of a file', {
        '// src/x.ts:12, ./a, ../b/, .github/x, libs/foo, foo/bar/':
          'src/x.ts, ./a, ../b/, .github/x, libs/foo, foo/bar/',
        '// foo.json, "README.md"': 'foo.json, README.md',
        '// `src/x.ts`, `libs/foo`, `foo.json`': 'src/x.ts, libs/foo, foo.json',
      }),
      ...refuses('a link to code', {
        '/** {@link fooBar} */': 'fooBar',
        '/** {@linkcode foo the text} */': 'foo the text',
        '/** @see foo */': 'foo',
        '/** One, @see foo. */': 'foo',
        '/** One, {@link example} */': 'example',
      }),
      ...refuses('an IP address', {
        '// 127.0.0.1, ::1': '127.0.0.1, ::1',
        '// `10.0.0.1`, `fe80::1`': '10.0.0.1, fe80::1',
      }),
      ...refuses('a member of this and of super', { '// this.x, `this.y`, `super.z`': 'this.y, super.z, this.x' }),
      ...refuses('a call with type arguments, and a type with one', {
        '// `read<string>(path)`, `Box<T>`': 'read, Box',
      }),
      ...refuses('a private member by its mark and a method after a dot', {
        '// `#count`, `.run()`': '#count, run',
      }),
      ...refuses('a name after a dot with a shape of its own', { '// `.fooBar`': 'fooBar' }),
      ...refuses('what is before the first call', { '// `a.b(1).c(2)`': 'a.b' }),
      ...refuses('a word that is a keyword only alone', {
        '// `get(x)`, `type.name`': 'get, type.name',
      }),
      ...refuses('a pattern of names in backticks', { '// `hashTo*`, `*Options`': 'hashTo*, *Options' }),
      {
        name: 'a name in backticks that is no parameter of its declaration',
        code: lines('/** `a`, `b` */', 'export function f(a) {}'),
        errors: [error('b')],
      },
      {
        name: 'a parameter outside backticks',
        code: lines('/** The fooBar. */', 'export function f(fooBar) {}'),
        errors: [error('fooBar')],
      },
      {
        name: 'a parameter of the function around it, inside the body',
        code: lines('export function f(a) {', '  // `a`', '  run()', '}'),
        errors: [error('a', 2)],
      },
      {
        name: 'a parameter of a parameter that is a function',
        code: lines('/** `cb`, `err` */', 'export type F = (cb: (err: 1) => void) => 1'),
        errors: [error('err')],
      },
      {
        name: 'what follows the example of a TSDoc',
        code: lines('/**', ' * @example', ' * fooBar()', ' * @returns bazQux', ' */'),
        errors: [error('bazQux')],
      },
      {
        name: 'the reason of a directive',
        code: lines(
          '// eslint-disable-next-line no-console -- fooBar',
          'run()',
          '// @ts-expect-error `keys` is there',
          'run()'
        ),
        errors: [error('fooBar'), error('keys', 3)],
      },
      {
        name: 'a word that only holds a name of the option allow, or has another case',
        code: '// TypeScripts myTypeScript Typescript typeScript libs/package.json',
        options: [{ allow: ['TypeScript', 'package.json'] }],
        errors: [error('libs/package.json, TypeScripts, myTypeScript, typeScript')],
      },
      ...refuses('a path by the options directories and scope', {
        '// dev/app, dev/, .out, .out/, .out.': 'dev/app, dev/, .out, .out/',
        '// `dev/app`, `.out`, dev\\app': 'dev/app, .out, dev\\app',
        '// @acme/core/parse, `@acme/core/parse`': '@acme/core/parse',
        '// @acme/core, `@acme/core`': '@acme/core',
        '// @acme/core/, `@acme/...`': '@acme/..., @acme/core/',
      }).map((test) => {
        return { ...test, options: [OWN_NAMES] as const }
      }),
      ...refuses('a command of the option commands in backticks, alone or with what follows it', {
        '// `ac`, `ac build <name>`': 'ac, ac build <name>',
        '/** `yarn test --watch`: runs them. */': 'yarn test --watch',
      }).map((test) => {
        return { ...test, options: [OWN_COMMANDS] as const }
      }),
      {
        name: 'a command that a line break splits',
        code: lines('// One, as `yarn', '// test` does.'),
        options: [OWN_COMMANDS],
        errors: [error('yarn test')],
      },
      {
        name: 'each name once, in one report at the first line of the comment',
        code: lines('export const x = 1', '', '// One.', '// fooBar, `fooBar`', '// fooBar, bazQux'),
        errors: [{ ...error('fooBar, bazQux', 3), endLine: 5 }],
      },
    ],
  }
)

vitest.describe('no-code-names-in-comments: types', () => {
  vitest.it('should take the names to allow and those of the project, and have one message', () => {
    vitest
      .expectTypeOf<NonNullable<typeof noCodeNamesInComments.defaultOptions>>()
      .toEqualTypeOf<[{ allow?: string[]; directories?: string[]; scope?: string; commands?: string[] }]>()
    vitest.expectTypeOf<keyof typeof noCodeNamesInComments.meta.messages>().toEqualTypeOf<'names-code'>()
  })
})
