import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import type { InvalidTestCase } from '@typescript-eslint/rule-tester'
import { tsdocOnlyOnExports } from '../src/tsdocOnlyOnExports'
import tsParser from '@typescript-eslint/parser'
import vueParser from 'vue-eslint-parser'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const lines = (...text: string[]) => {
  return text.join('\n')
}
// One error for each line that holds a comment of the word "no"
const refuses = (name: string, ...text: string[]): InvalidTestCase<'not-on-an-export', []> => {
  const errors = text.flatMap((line, index) => {
    return /\/\*+ no\b/.test(line) ? [{ messageId: 'not-on-an-export' as const, line: index + 1 }] : []
  })
  return { name, code: lines(...text), errors }
}
const inComponent = {
  filename: 'A.vue',
  languageOptions: { parser: vueParser, parserOptions: { parser: tsParser } },
}
const script = (...text: string[]) => {
  return ['<script setup lang="ts">', ...text, '</script>']
}

new RuleTester().run('tsdoc-only-on-exports', tsdocOnlyOnExports, {
  valid: [
    { name: 'a line comment anywhere', code: lines('// One', 'const x = 1 // Two') },
    {
      name: 'an exported declaration of each kind',
      code: lines(
        '/** yes */',
        'export const a = 1',
        '/** yes */',
        'export function f() {}',
        '/** yes */',
        'export class C {}',
        '/** yes */',
        'export type T = 1',
        '/** yes */',
        'export interface I {}',
        '/** yes */',
        'export enum E {}'
      ),
    },
    { name: 'a default export', code: lines('/** yes */', 'export default function () {}') },
    { name: 'an export assignment', code: lines('/** yes */', 'export = 1') },
    {
      name: 'a decorated export, with the decorator before the export and after it',
      code: lines(
        '/** yes */',
        '@dec()',
        'export class C {}',
        '/** yes */',
        'export @dec() class D {}',
        'export class E {',
        '  /** yes */',
        '  @dec() a = 1',
        '}'
      ),
    },
    {
      name: 'each overload of an export',
      code: lines(
        '/** yes */',
        'export function f(a: 1): 1',
        '/** yes */',
        'export function f(a: 2): 2',
        'export function f(a: any) { return a }'
      ),
    },
    {
      name: 'a declaration that is exported later, by its name, as the default and by an assignment',
      code: lines(
        '/** yes */',
        'const a = { /** yes */ b: 1 }',
        'export { a as c }',
        '/** yes */',
        'function f() {}',
        'export default f'
      ),
    },
    { name: 'a declaration of an export assignment', code: lines('/** yes */', 'class A {}', 'export = A') },
    {
      name: 'what an exported namespace exports',
      code: lines('/** yes */', 'export namespace N {', '  /** yes */', '  export const a = 1', '}'),
    },
    {
      name: 'a public and a protected member of a class, and its constructor',
      code: lines(
        'export abstract class C {',
        '  /** yes */',
        '  a = 1',
        '  /** yes */',
        '  protected b = 1',
        '  /** yes */',
        '  abstract c: 1',
        '  /** yes */',
        '  constructor(',
        '    /** yes */',
        '    private readonly d: 1',
        '  ) {}',
        '  /** yes */',
        '  get e() { return 1 }',
        '}'
      ),
    },
    {
      name: 'a member of an interface: a property, a method, an index, a call and a constructor',
      code: lines(
        'export interface I {',
        '  /** yes */',
        '  a: 1',
        '  /** yes */',
        '  b(): 1',
        '  /** yes */',
        '  [key: string]: 1',
        '  /** yes */',
        '  (): 1',
        '  /** yes */',
        '  new (): I',
        '}'
      ),
    },
    {
      name: 'a property at any depth',
      code: lines(
        'export const a = {',
        '  b: [',
        '    {',
        '      /** yes */',
        '      c: 1,',
        '      /** yes */',
        '      d() {}',
        '    }',
        '  ]',
        '}'
      ),
    },
    {
      name: 'a parameter, a type parameter, and a member of the type of a parameter and of what is returned',
      code: lines(
        'export function f<',
        '  /** yes */',
        '  T',
        '>(',
        '  /** yes */',
        '  a: 1,',
        '  /** yes */',
        '  { b }: { /** yes */ b: 1 },',
        '  /** yes */',
        '  ...rest: T[]',
        '): { /** yes */ c: 1 } {}'
      ),
    },
    {
      name: 'a member of an enum, a member of a union and a named one of a tuple',
      code: lines(
        'export enum E {',
        '  /** yes */',
        '  A',
        '}',
        'export type U =',
        '  /** yes */',
        "  | 'a'",
        '  /** yes */',
        "  | 'b'",
        'export type T = [/** yes */ a: 1]'
      ),
    },
    {
      name: 'an export with a directive between it and its TSDoc',
      code: lines('/** yes */', '// @ts-expect-error', 'export const a = 1'),
    },
    {
      name: 'a member of a type that an export takes, returns, extends or holds, however deep',
      code: lines(
        'type Taken = {',
        '  /** yes */',
        '  a: Deep[]',
        '}',
        'interface Deep {',
        '  /** yes */',
        '  b: 1',
        '}',
        'type Returned = { /** yes */ c: 1 }',
        'export function f(x: Taken): Promise<Returned> {}',
        'interface Base { /** yes */ d: 1 }',
        'export interface I extends Base {}',
        'class Parent { /** yes */ e = 1 }',
        'interface Contract { /** yes */ f: 1 }',
        'export class C extends Parent implements Contract { f = new Held() }',
        'class Held { /** yes */ g = 1 }'
      ),
    },
    {
      name: 'a member of a type that holds itself, reached by an export below',
      code: lines(
        'interface Tree {',
        '  /** yes */',
        '  children: Tree[]',
        '}',
        'function f(tree: Tree) {}',
        'export { f }'
      ),
    },
    {
      name: 'a member of the constants that an export is made of',
      code: lines(
        'const one = { /** yes */ a: 1 }',
        'const two = { /** yes */ b: 1 }',
        'const three = { /** yes */ c: 1 }',
        'const four = { /** yes */ d: 1 } as const',
        'export default { one, two: [two], ...three, four: four satisfies object }',
        'const five = { /** yes */ e: 1 }',
        'export type Five = typeof five',
        'const six = { /** yes */ f: 1 }',
        'export const seven = six'
      ),
    },
    {
      name: 'an export of a component',
      ...inComponent,
      code: lines(...script('/** yes */', 'export type A = 1')),
    },
    {
      name: 'a member of what each macro of a component takes, written in place',
      ...inComponent,
      code: lines(
        ...script(
          'const props = withDefaults(defineProps<{',
          '  /** yes */',
          '  a: 1',
          '}>(), {})',
          'const emit = defineEmits<{',
          '  /** yes */',
          "  (e: 'x'): void",
          '}>()',
          'defineSlots<{ /** yes */ b: 1 }>()',
          'defineModel({ /** yes */ required: true })',
          'defineExpose({',
          '  /** yes */',
          '  run() {}',
          '})'
        )
      ),
    },
    {
      name: 'a member of a type that a macro takes by name, joined and extended',
      ...inComponent,
      code: lines(
        ...script(
          'type Props = Joined & { /** yes */ a: 1 }',
          'type Joined = { /** yes */ b: 1 }',
          'interface Emits extends Base { /** yes */ c: [] }',
          'interface Base { /** yes */ d: [] }',
          'defineProps<Props>()',
          'defineEmits<Emits>()'
        )
      ),
    },
    {
      name: 'a comment of several lines that a directive above it lets stand',
      code: lines(
        'run()',
        '// eslint-disable-next-line @rule-tester/tsdoc-only-on-exports',
        '/**',
        ' * One.',
        ' */',
        'const a = 1'
      ),
    },
  ],

  invalid: [
    refuses(
      'a declaration that is not exported, and a part of it at any depth',
      '/** no */',
      'const a = {',
      '  b: {',
      '    /** no */',
      '    c: 1',
      '  }',
      '}',
      '/** no */',
      'function f(/** no */ x) {}',
      '/** no */',
      'interface I {',
      '  /** no */',
      '  a: 1',
      '}'
    ),
    refuses(
      'inside a body, on something and on nothing',
      'export function f() {',
      '  /** no */',
      '  const a = { /** no */ b: 1 }',
      '  if (a) {',
      '    /** no */',
      '  }',
      '}',
      'export const g = () => {',
      '  /** no */',
      '}',
      'export class C {',
      '  static {',
      '    /** no */',
      '    this.a = {',
      '      /** no */',
      '      b: 1',
      '    }',
      '  }',
      '}'
    ),
    refuses(
      'an import, a statement and an export of what others declare',
      '/** no */',
      "import a from 'a'",
      '/** no */',
      'run()',
      '/** no */',
      'if (a) {}',
      '/** no */',
      "export * from 'b'"
    ),
    refuses(
      'a declaration of the name that an export takes from another file',
      '/** no */',
      'const a = 1',
      "export { a } from 'b'"
    ),
    refuses('a file: at its top and at its end', '/** no */', '', 'export const a = 1', '/** no */'),
    refuses(
      'a block comment that is no TSDoc',
      '/* no */',
      'export const a = {',
      '  /* no */',
      '  b: /* no */ 1',
      '}'
    ),
    refuses('a TSDoc after the code of its line', 'export const a = 1 /** no */', 'export const b = 1'),
    refuses('a TSDoc that a blank line parts from the export', '/** no */', '', 'export const a = 1'),
    refuses('the first of two TSDocs above an export', '/** no */', '/** yes */', 'export const a = 1'),
    refuses(
      'a private member, and what is inside one',
      'export class C {',
      '  /** no */',
      '  private a = { /** no */ b: 1 }',
      '  /** no */',
      '  #c = 1',
      '  private d(',
      '    /** no */',
      '    e',
      '  ) {}',
      '}'
    ),
    refuses(
      'an element with no name of an array and of a tuple',
      'export const a = [',
      '  /** no */',
      '  1',
      ']',
      'export type T = [/** no */ string]'
    ),
    refuses(
      'the declaration that an export takes, and a private member of it',
      '/** no */',
      'type Taken = { /** yes */ a: 1 }',
      '/** no */',
      'class Held {',
      '  /** no */',
      '  private b = 1',
      '}',
      'export function f(x: Taken): Held {}'
    ),
    refuses(
      'a member of what only a body, a private member or no export uses',
      'type InBody = { /** no */ a: 1 }',
      'export function f() {',
      '  const x: InBody = run()',
      '}',
      'type InPrivate = { /** no */ b: 1 }',
      'export class C {',
      '  private c: InPrivate',
      '}',
      'type Unused = { /** no */ d: 1 }'
    ),
    refuses(
      'a member of a constant that an export only calls, or names as a key or a parameter',
      'const key = { /** no */ a: 1 }',
      'const called = { /** no */ b: 1 }',
      'export const c = { key: 1, d: called() }',
      'export function f({ e: key }) {}'
    ),
    {
      ...refuses(
        'the call of a macro, the type it takes and a member of another type',
        ...script(
          '/** no */',
          'type Props = { /** yes */ a: 1 }',
          'type Other = { /** no */ b: 1 }',
          '/** no */',
          'const props = defineProps<Props>()',
          '/** no */',
          'defineExpose({',
          '  run() {',
          '    /** no */',
          '  }',
          '})'
        )
      ),
      ...inComponent,
    },
    refuses('a member of what a macro takes outside a component', 'defineProps<{ /** no */ a: 1 }>()'),
    {
      name: 'a comment of several lines, at its first',
      code: lines('/**', ' * One.', ' */', 'const a = 1'),
      errors: [{ messageId: 'not-on-an-export', line: 1, endLine: 3 }],
    },
  ],
})

vitest.describe('tsdoc-only-on-exports: types', () => {
  vitest.it('should have one message', () => {
    vitest.expectTypeOf<keyof typeof tsdocOnlyOnExports.meta.messages>().toEqualTypeOf<'not-on-an-export'>()
  })
})
