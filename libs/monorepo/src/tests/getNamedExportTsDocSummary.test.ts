import { describe } from 'vitest'
import { expect } from 'vitest'
import { getNamedExportTsDocSummary } from '../getNamedExportTsDocSummary'
import { it } from 'vitest'

describe(getNamedExportTsDocSummary.name, () => {
  it('should return the TSDoc summary for a named export', () => {
    const code = ['/**', ' * Does something useful.', ' */', 'export function doSomething() {}'].join('\n')
    const result = getNamedExportTsDocSummary('doSomething', code)
    expect(result).toBe('Does something useful.')
  })

  it('should take the text between /** and */ of a one-line comment as the summary', () => {
    const code = ['/** Does something useful. */', 'export function doSomething() {}'].join('\n')
    expect(getNamedExportTsDocSummary('doSomething', code)).toBe('Does something useful.')
  })

  it('should find the one-line comment of each export, among comments of more lines', () => {
    const code = [
      '/** Docs for alpha. */',
      'export function alpha() {}',
      '/**',
      ' * Docs for beta.',
      ' */',
      'export function beta() {}',
      '/** Docs for gamma. */',
      'export const gamma = 1',
    ].join('\n')
    expect(getNamedExportTsDocSummary('alpha', code)).toBe('Docs for alpha.')
    expect(getNamedExportTsDocSummary('beta', code)).toBe('Docs for beta.')
    expect(getNamedExportTsDocSummary('gamma', code)).toBe('Docs for gamma.')
  })

  it('should give an empty summary for a one-line comment that only has a block tag, as for one of more lines', () => {
    const code = ['/** @internal */', 'export function hidden() {}'].join('\n')
    expect(getNamedExportTsDocSummary('hidden', code)).toBe('')
  })

  it('should return undefined for non-existent export', () => {
    const code = ['/**', ' * Does something.', ' */', 'export function doSomething() {}'].join('\n')
    const result = getNamedExportTsDocSummary('nonExistent', code)
    expect(result).toBeUndefined()
  })

  it('should skip default exports', () => {
    const code = ['/**', ' * Default thing.', ' */', 'export default function foo() {}'].join('\n')
    const result = getNamedExportTsDocSummary('foo', code)
    expect(result).toBeUndefined()
  })

  it('should handle multi-line TSDoc summaries', () => {
    const code = [
      '/**',
      ' * First line of the summary.',
      ' * Second line continues here.',
      ' */',
      'export function myFunc() {}',
    ].join('\n')
    const result = getNamedExportTsDocSummary('myFunc', code)
    expect(result).toBe('First line of the summary. Second line continues here.')
  })

  it('should stop at @tags', () => {
    const code = [
      '/**',
      ' * Summary text.',
      ' * @param x A number.',
      ' */',
      'export function calc(x: number) {}',
    ].join('\n')
    const result = getNamedExportTsDocSummary('calc', code)
    expect(result).toBe('Summary text.')
  })

  it('should keep an @ inside the summary, and stop only at a block tag', () => {
    const code = [
      '/**',
      ' * The versions of the packages and their `@types/` packages, by `@scope` name.',
      ' *',
      ' * @example',
      ' */',
      'export function getVersions() {}',
    ].join('\n')
    expect(getNamedExportTsDocSummary('getVersions', code)).toBe(
      'The versions of the packages and their `@types/` packages, by `@scope` name.'
    )
  })

  it('should not take a name for the start of a longer one', () => {
    const code = ['/**', ' * Docs for fooBar.', ' */', 'export function fooBar() {}'].join('\n')
    expect(getNamedExportTsDocSummary('foo', code)).toBeUndefined()
    expect(getNamedExportTsDocSummary('fooBar', code)).toBe('Docs for fooBar.')
  })

  it('should not take a name that the export only mentions', () => {
    const code = ['/**', ' * Docs for x.', ' */', 'export const x: Thing = make()'].join('\n')
    expect(getNamedExportTsDocSummary('Thing', code)).toBeUndefined()
    expect(getNamedExportTsDocSummary('x', code)).toBe('Docs for x.')
  })

  it('should find a name that a file re-exports, also renamed, and not one it only starts', () => {
    const doc = (line: string) => {
      return ['/**', ' * Docs.', ' */', line].join('\n')
    }
    expect(getNamedExportTsDocSummary('round', doc("export { round } from 'es-toolkit'"))).toBe('Docs.')
    expect(getNamedExportTsDocSummary('round', doc("export { a, roundUp as round } from 'x'"))).toBe('Docs.')
    expect(getNamedExportTsDocSummary('Type', doc("export type { Type } from './types'"))).toBe('Docs.')
    expect(getNamedExportTsDocSummary('round', doc("export { roundUp } from 'x'"))).toBeUndefined()
    expect(getNamedExportTsDocSummary('round', doc("export { myround } from 'x'"))).toBeUndefined()
  })

  it('should find every kind of declaration', () => {
    for (const declaration of [
      'export class Cls<T> {}',
      'export abstract class Cls {}',
      'export async function Cls() {}',
      'export function* Cls() {}',
      'export interface Cls {}',
      'export type Cls = string',
      'export enum Cls {}',
      'export declare const Cls: number',
    ]) {
      expect(getNamedExportTsDocSummary('Cls', ['/**', ' * Docs.', ' */', declaration].join('\n'))).toBe('Docs.')
    }
  })

  it('should return undefined for code without TSDoc', () => {
    const code = 'export function noDoc() {}'
    const result = getNamedExportTsDocSummary('noDoc', code)
    expect(result).toBeUndefined()
  })

  it('should not match a different named export', () => {
    const code = [
      '/**',
      ' * Docs for alpha.',
      ' */',
      'export function alpha() {}',
      '/**',
      ' * Docs for beta.',
      ' */',
      'export function beta() {}',
    ].join('\n')
    expect(getNamedExportTsDocSummary('alpha', code)).toBe('Docs for alpha.')
    expect(getNamedExportTsDocSummary('beta', code)).toBe('Docs for beta.')
    expect(getNamedExportTsDocSummary('gamma', code)).toBeUndefined()
  })

  it('should handle export with no nextLine', () => {
    const code = ['/**', ' * Orphan comment.', ' */'].join('\n')
    const result = getNamedExportTsDocSummary('anything', code)
    expect(result).toBeUndefined()
  })
})
