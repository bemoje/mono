import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { unlessCancelled } from '../lib/unlessCancelled'

describe(unlessCancelled.name, () => {
  it('should give the answer of the prompt', async () => {
    expect(await unlessCancelled(Promise.resolve('yes'))).toBe('yes')
  })

  it('should give undefined for a prompt that is cancelled', async () => {
    const cancelled = Object.assign(new Error('User force closed the prompt'), { name: 'ExitPromptError' })
    expect(await unlessCancelled(Promise.reject(cancelled))).toBeUndefined()
  })

  it('should throw any other error on', async () => {
    await expect(unlessCancelled(Promise.reject(new Error('broken')))).rejects.toThrow('broken')
    const notAnError = Object.assign(Object.create(null), { name: 'ExitPromptError' })
    await expect(unlessCancelled(Promise.reject(notAnError))).rejects.toBe(notAnError)
  })
})
