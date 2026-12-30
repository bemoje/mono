import { AutocompleteMultiselectPrompt } from '../src/AutocompleteMultiselectPrompt'
import { PassThrough } from 'node:stream'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isCancel } from '../src/isCancel'
import { it } from 'vitest'

/** What a prompt resolves to after the keys. */
async function answerAfter(...keys: string[]): Promise<unknown> {
  const input = new PassThrough()
  const prompt = new AutocompleteMultiselectPrompt<string>({
    message: 'Fruits?',
    options: [{ value: 'apple' }],
    input: input as never,
    output: new PassThrough() as never,
  })
  const answer = prompt.start()
  for (const key of keys) {
    input.write(key)
    await new Promise((resolve) => {
      return setTimeout(resolve, 5)
    })
  }
  return answer
}

describe(isCancel.name, () => {
  it('should be true for what a prompt that is cancelled resolves to', async () => {
    expect(isCancel(await answerAfter('\u0003'))).toBe(true)
  })

  it('should be false for what a prompt that is submitted resolves to, also with nothing selected', async () => {
    expect(isCancel(await answerAfter('\r'))).toBe(false)
    expect(isCancel([])).toBe(false)
  })

  it('should be false for another symbol, and for nothing', () => {
    expect(isCancel(Symbol('clack:cancel'))).toBe(false)
    expect(isCancel(undefined)).toBe(false)
  })
})
