import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import assert from 'node:assert'
import { formatCommandLine } from '../../src/internal/formatCommandLine'

describe(formatCommandLine.name, () => {
  function format(...args: string[]) {
    return formatCommandLine({ program: 'npm', args: ['run', 'dev', ...args] })
  }

  it('examples', () => {
    expect(() => {
      assert.strictEqual(format('--', '--watch', 'a b'), "npm run dev -- --watch 'a b'")
    }).not.toThrow()
  })

  it('should quote what would not read as one word', () => {
    expect(format('', ' x ', '--name=a b', 'a&b')).toBe("npm run dev '' ' x ' '--name=a b' 'a&b'")
  })

  it('should quote a word with a single quote in double quotes', () => {
    expect(format("it's")).toBe(`npm run dev "it's"`)
  })

  it('should highlight the script only', () => {
    const commandLine = { program: 'npm', args: ['run', 'run', 'run'] }
    const highlighted = formatCommandLine(commandLine, (script) => {
      return `<${script}>`
    })
    expect(highlighted).toBe('npm run <run> run')
  })
})
