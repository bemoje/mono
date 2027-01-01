import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import assert from 'node:assert'
import { listTextsOf } from '../../../src/internal/completion/listTextsOf'

describe(listTextsOf.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        listTextsOf(
          [
            { text: '--all', term: '-a, --all', description: 'Show all.' },
            { text: '--debug', term: '    --debug', description: 'Show the stack.' },
          ],
          80
        ),
        ['-a, --all    Show all.', '    --debug  Show the stack.']
      )
    }).not.toThrow()
  })

  it('should show the term alone where there is no description, which no other term is lined up to', () => {
    expect(
      listTextsOf(
        [
          { text: 'a', description: 'One.' },
          { text: 'a-longer-one', description: ' \n ' },
        ],
        80
      )
    ).toEqual(['a  One.', 'a-longer-one'])
  })

  it('should put a description on one line, without its styles', () => {
    expect(listTextsOf([{ text: 'a', description: ' One\n\ttwo \u001B[31mred\u001B[0m.\n' }], 80)).toEqual([
      'a  One two red.',
    ])
  })

  it('should cut a line to what a menu leaves of the terminal, 80 columns where it does not say', () => {
    const lineOf = (terminalWidth: number) => {
      return listTextsOf([{ text: 'a', description: 'x'.repeat(200) }], terminalWidth)[0]
    }
    expect(lineOf(80)).toBe(`a  ${'x'.repeat(65)} ...`)
    expect(lineOf(0)).toBe(lineOf(80))
    expect(lineOf(120)).toHaveLength(112)
    // some of a description is left also in a terminal that has no room for it
    expect(lineOf(10)).toBe(`a  ${'x'.repeat(16)} ...`)
  })

  it('should cut no term, and line up no description after one that is too long', () => {
    const term = 'c'.repeat(80)
    const [short, long] = listTextsOf(
      [
        { text: 'b', description: 'One.' },
        { text: term, description: 'word '.repeat(30) },
      ],
      80
    )
    expect(short).toBe('b  One.')
    expect(long.startsWith(`${term}  word `)).toBe(true)
    expect(long.endsWith(' ...')).toBe(true)
  })
})
