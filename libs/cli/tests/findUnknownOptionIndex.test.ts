import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findUnknownOptionIndex } from '../src/findUnknownOptionIndex'
import { it } from 'vitest'

const root = new Command('dk').addCommand('lint', (cmd) => {
  return cmd
    .addArgument('[globs...]', { description: 'globs' })
    .addOption('-p, --plan', { description: 'plan' })
    .addOption('-f, --force', { description: 'force' })
    .addOption('-d, --dry-run', { description: 'dry run' })
    .addOption('-c, --concurrency <n>', { description: 'concurrency' })
})
const lint = root.commands.lint

describe(findUnknownOptionIndex.name, () => {
  it('should give the index of the first word that reads as an option and is none of the command', () => {
    expect(findUnknownOptionIndex(lint, ['src', '--plan', '--max-warnings', '0', '--zz'])).toBe(2)
    expect(findUnknownOptionIndex(lint, ['-t', 'a name'])).toBe(0)
  })

  it('should give -1 when every option is the command, its own or inherited, long, short or negated', () => {
    expect(findUnknownOptionIndex(lint, ['--plan', '-f', '--no-force', '--dry-run', '--help', '-h'])).toBe(-1)
    expect(findUnknownOptionIndex(lint, [])).toBe(-1)
  })

  it('should give that of a long name typed in camel case', () => {
    expect(findUnknownOptionIndex(lint, ['--plan', '--dryRun'])).toBe(1)
    expect(findUnknownOptionIndex(lint, ['--no-dryRun'])).toBe(0)
  })

  it('should take short options given together, and fail them on one it does not know', () => {
    expect(findUnknownOptionIndex(lint, ['-pf'])).toBe(-1)
    expect(findUnknownOptionIndex(lint, ['-pz'])).toBe(0)
  })

  it('should skip the value of an option that takes one, in each way it can be given', () => {
    expect(
      findUnknownOptionIndex(lint, ['-c', '2', '--concurrency', '3', '-c4', '--concurrency=5', '-pc', '6'])
    ).toBe(-1)
    expect(findUnknownOptionIndex(lint, ['--concurrency=2', '--zz=1'])).toBe(1)
  })

  it('should take no value where there is none, or where the next word reads as an option', () => {
    expect(findUnknownOptionIndex(lint, ['--plan', '-c'])).toBe(-1)
    expect(findUnknownOptionIndex(lint, ['--concurrency', '--zz'])).toBe(1)
    expect(findUnknownOptionIndex(lint, ['-c', '-z'])).toBe(1)
  })

  it('should take neither a value such as - or -3, nor the words after -- for an option', () => {
    expect(findUnknownOptionIndex(lint, ['-', '-3', '-2.5', '--', '--zz'])).toBe(-1)
  })

  it('should not take a negated option that takes a value for one it knows', () => {
    expect(findUnknownOptionIndex(lint, ['--no-concurrency'])).toBe(0)
  })
})
