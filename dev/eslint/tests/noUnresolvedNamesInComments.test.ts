import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noUnresolvedNamesInComments } from '../src/noUnresolvedNamesInComments'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const lines = (...text: string[]) => {
  return text.join('\n')
}
const error = (names: string, line = 1) => {
  return { messageId: 'unresolved', data: { names }, line } as const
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
  'no-unresolved-names-in-comments',
  noUnresolvedNamesInComments,
  {
    valid: [
      ...letsStand('a keyword, a built-in and a member of one', [
        '// `const`, `string`, `readonly`, `get`',
        '// `Map`, `new Map()`, `Object.keys({}).length`, `process.cwd()`, `import.meta.url`, `import(x)`',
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
        code: lines(
          '/**',
          ' * ```ts',
          ' * fooBar()',
          ' *',
          ' * @see bazQux',
          ' * {@link fooBar}',
          ' * ```',
          ' */'
        ),
      },
      {
        name: 'a fenced block by more marks around another, and one that is not closed',
        code: lines(
          '/**',
          ' * ````',
          ' * ```',
          ' * fooBar()',
          ' * ```',
          ' * ````',
          ' * ~~~',
          ' * bazQux()',
          ' */'
        ),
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
        name: 'a parameter of a parameter that is a function, also of one with a default and of a property',
        code: lines(
          '/** `a`, `b` */',
          'export type F = (a: (b: 1) => void) => 1',
          '/** `c` */',
          'export function f(x: (c: 1) => void = y) {}',
          'export class A {',
          '  /** `d` */',
          '  constructor(private x: (d: 1) => void) {}',
          '}'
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
      ...Object.entries({
        'a class': 'export class A { @ a = 1; #b = 1; private c() {} get d() {} constructor(private e = 1) {} }',
        'a class with no name': 'export default class { @ a = 1; #b = 1; c() {} d() {} e() {} }',
        'an interface': 'export interface A { @ a(): 1; "#b": 1; c: 1; d: 1; e: 1 }',
        'a type': 'export type A = { @ a: 1; "#b": 1; c: 1 } & ({ d: 1 } | { e: 1 })',
        'an enum': 'export enum A { @ a, "#b", c, d, e }',
      }).flatMap(([what, declaration]) => {
        const doc = '\n/** `a`, `#b`, `c()`, `this.d`, `.e()`, {@link c}, {@linkcode d()} */\n'
        return [
          { name: `a member of ${what}, on another member`, code: declaration.replace('@', doc) },
          { name: `a member of ${what}, on it`, code: `${doc.trim()}\n${declaration.replace('@', '')}` },
        ]
      }),
      {
        name: 'a member of a type around the one that holds the declaration, and of the class around a body',
        code: lines(
          'export type A = {',
          '  a: 1',
          '  b: {',
          '    /** `a`, `c` */',
          '    c: 1',
          '  }',
          '}',
          'export class B {',
          '  #d = 1',
          '  run() {',
          '    // `this.#d`',
          '    stop()',
          '  }',
          '}'
        ),
      },
      {
        name: 'what the file declares and imports, in each form',
        code: lines(
          "import a, { b as c } from 'x'",
          "import type * as d from 'x'",
          '// `a`, `c()`, `d`, `e(1)`, `new F(a, { c: [h] })`, `G<I>`, `h`, `I`, `await e()`',
          '// {@link a}, {@link c the text}, {@link d|the text}, {@linkplain F}, {@inheritDoc G}',
          '/** @see I */',
          'function e() {}',
          'class F {}',
          'interface G {}',
          'const { x: [h] } = a',
          'type I = 1'
        ),
      },
      {
        name: 'a member of what the file declares',
        code: lines(
          '// `A.a`, `A.a()`, {@link A.a}, {@link A#a}, {@link A.#b}, `B.c`, `C.d`, `D.e`',
          'class A { a() {}; #b = 1 }',
          'interface B { c: 1 }',
          'type C = { d: 1 }',
          'enum D { e }'
        ),
      },
      {
        name: 'what the body around it declares, and the parameters of its function',
        code: lines(
          'function f(a) {',
          '  const b = 1',
          '  for (const c of a) {',
          '    // `a`, `b`, `c`',
          '    run()',
          '  }',
          '}'
        ),
      },
      {
        name: 'the docs of a class and of the types beside it',
        code: lines(
          "import type { Help } from './Help'",
          'export class Command<P> {',
          '  /**',
          '   * Add a plugin: a function that adds options, commands or hooks to this command.',
          '   *',
          '   * ```ts',
          "   * new Command('app').use(env({ prefix: 'APP' }))",
          '   * ```',
          '   *',
          '   * To offer something to other code, the plugin calls its second parameter, `mount`, with a name and an object. The',
          '   * object is then `cmd.plugins.<name>`, on this command and on every command below it.',
          '   *',
          '   * @throws When `mount` is called with a name that this command already has.',
          '   */',
          '  use(plugin: (cmd: this, mount: Mount) => Result): Result {}',
          '  /**',
          '   * The callback runs once, after every `onSetup` callback. An error it throws comes out of `parseArgv` or',
          '   * `renderHelp`. To change only settings, use `setHelpSettings`. {@link Middleware} shows how to write one. See',
          '   * also {@link Help}.',
          '   */',
          '  onReady(callback: () => void): this {}',
          '  onSetup() {}',
          '  parseArgv() {}',
          '  renderHelp() {}',
          '  setHelpSettings() {}',
          '}',
          '/**',
          ' * Code that runs around the action of a command.',
          ' *',
          ' * `next()` runs the rest: the middleware inside this one, then the action.',
          ' */',
          'export type Middleware = (ctx: RunContext, next: () => Promise<unknown>) => unknown',
          '/** `--ext ts md` is one parsed option: its option is `--ext`, its values are `' +
            "['ts', 'md']" +
            '`. */',
          'export type ParsedOption = { option: 1 }'
        ),
      },
      {
        name: 'a type import that only comments name, which then counts as used',
        code: lines(
          '/* eslint no-unused-vars: 2 */',
          "import type { A } from 'x'",
          "import { type B } from 'x'",
          "import type C from 'x'",
          '/** {@link A}, `B` */',
          'export const x = 1',
          '/** `C` */',
          'export const y = 1'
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
        '/** {@linkcode foo the text} */': 'foo',
        '/** {@link foo.bar|the fooBar} */': 'foo.bar, fooBar',
        '/** {@link foo!bar} */': 'foo!bar',
        '/** {@link foo https://example.com} */': 'foo',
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
        name: 'a member that the class or type does not have, or has elsewhere',
        code: lines(
          'export class A extends B {',
          '  /** `old`, `this.old`, `.run()`, {@link old}, `b`, `c` */',
          '  a = { b: 1 }',
          '}',
          'const run = 1',
          'export type D = { c: 1 }'
        ),
        errors: [error('old, this.old, run, b, c', 2)],
      },
      {
        name: 'a member that what the file declares does not have, and one of what it imports',
        code: lines(
          "import { B } from 'x'",
          '/** {@link A.old}, {@link A#old}, `A.old()`, `A.a.b`, {@link B.a}, `B.b` */',
          'export class A { a = 1 }'
        ),
        errors: [error('A.old, B.a, A.a.b, B.b', 2)],
      },
      {
        name: 'a name that an import renames, a global, and what another function declares',
        code: lines(
          "import { a as b } from 'x'",
          '// `a`, {@link a}, {@link Map}, `c`, `d`',
          'run()',
          'function f(c) { const d = 1 }'
        ),
        errors: [error('a, Map, c, d', 2)],
      },
      {
        name: 'a name in what is passed to one that resolves, and a member of what it gives',
        code: lines('// `a(b, { c: d.e }, () => f)`, `new a<G>()`, `a(1).h`, `a().then(i)`', 'const a = 1'),
        errors: [error('b, c, d.e, f, G, .h, .then, i')],
      },
      {
        name: 'a name in the brackets of a built-in, and that of an array',
        code: lines(
          '// `Map<string, Foo>`, `Promise<Bar[]>`, `Object.keys(baz)`, `Qux[]`, `a(import.meta.url, Object.keys(b).length)`',
          'const a = 1'
        ),
        errors: [error('Foo, Bar, baz, Qux, b')],
      },
      {
        name: 'a name after a code block by any fence, and in backticks by three on one line',
        code: lines('/**', ' * ~~~', ' * ```', ' * foo()', ' * ~~~', ' * `bar`, ```baz```', ' */', 'run()'),
        errors: [error('bar, baz')],
      },
      {
        name: 'a name that resolves, outside backticks',
        code: lines('// fooBar, `fooBar`', 'const fooBar = 1'),
        errors: [error('fooBar')],
      },
      {
        name: 'a pattern of names, and a name in the text of a link that resolves',
        code: lines('// `foo*`, {@link foo and bazQux}', 'const foo = 1'),
        errors: [error('foo*, bazQux')],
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

vitest.describe('no-unresolved-names-in-comments: types', () => {
  vitest.it('should take the names to allow and those of the project, and have one message', () => {
    vitest
      .expectTypeOf<NonNullable<typeof noUnresolvedNamesInComments.defaultOptions>>()
      .toEqualTypeOf<[{ allow?: string[]; directories?: string[]; scope?: string; commands?: string[] }]>()
    vitest.expectTypeOf<keyof typeof noUnresolvedNamesInComments.meta.messages>().toEqualTypeOf<'unresolved'>()
  })
})
