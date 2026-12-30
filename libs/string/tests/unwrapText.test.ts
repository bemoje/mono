import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { unwrapText } from '../src/unwrapText'

describe(unwrapText.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(unwrapText('<p>Hi</p>', '<p>', '</p>'), 'Hi', 'left and right')
      assert.strictEqual(unwrapText('"Hi"', '"'), 'Hi', 'the same at both ends')
      assert.strictEqual(unwrapText(' "Hi" '.trim(), '"'), 'Hi', 'quotes inside whitespace')
    }).not.toThrow()
  })

  it('should leave a text that has only one side', () => {
    expect(unwrapText('list[0]', '[', ']')).toBe('list[0]')
    expect(unwrapText('say "hi"', '"')).toBe('say "hi"')
    expect(unwrapText('hello world', 'hello', 'test')).toBe('hello world')
    expect(unwrapText('hello world', 'test', 'world')).toBe('hello world')
  })

  it('should not trim the text', () => {
    expect(unwrapText(' a ', '"')).toBe(' a ')
    expect(unwrapText(' "a" ', '"')).toBe(' "a" ')
  })

  it('should not count one quote as both sides', () => {
    expect(unwrapText('"', '"')).toBe('"')
    expect(unwrapText('""', '"')).toBe('')
  })

  it('should leave a text in which the two sides overlap', () => {
    expect(unwrapText('aba', 'ab', 'ba')).toBe('aba')
    expect(unwrapText('abba', 'ab', 'ba')).toBe('')
  })

  it('should take off one pair only', () => {
    expect(unwrapText('[[a]]', '[', ']')).toBe('[a]')
  })

  it('should take regex specials literally', () => {
    expect(unwrapText('.*a$^', '.*', '$^')).toBe('a')
    expect(unwrapText('xxa', '.*')).toBe('xxa')
  })

  it('should tell upper from lower case', () => {
    expect(unwrapText('Hello World', 'hello', 'world')).toBe('Hello World')
  })

  it('should take the lines of a text for one text', () => {
    expect(unwrapText('a]\nb', '', ']')).toBe('a]\nb')
    expect(unwrapText('[a\nb]', '[', ']')).toBe('a\nb')
  })

  it('should take off the one side that is not empty', () => {
    expect(unwrapText('hello world', 'hello', '')).toBe(' world')
    expect(unwrapText('hello world', '', 'world')).toBe('hello ')
    expect(unwrapText('hello world', '', '')).toBe('hello world')
  })

  it('should take the left side for the right one when only one is given', () => {
    expect(unwrapText('**a**', '**')).toBe('a')
    expect(unwrapText('[a[', '[')).toBe('a')
    expect(unwrapText('[a]', '[')).toBe('[a]')
  })

  it('should take no flags, and give a string', () => {
    expectTypeOf(unwrapText).parameters.toEqualTypeOf<[text: string, left: string, right?: string]>()
    expectTypeOf(unwrapText).returns.toEqualTypeOf<string>()
  })
})
