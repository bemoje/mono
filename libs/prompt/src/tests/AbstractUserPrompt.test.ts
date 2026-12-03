import { AbstractUserPrompt } from '../AbstractUserPrompt'
import type { Choice } from 'prompts'
import type { ICommonPromptFields } from '../types/ICommonPromptFields'
import { PassThrough } from 'stream'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import prompts from 'prompts'
import { vi } from 'vitest'

class TestPrompt extends AbstractUserPrompt<ICommonPromptFields, string> {
  constructor(message: string) {
    super('text', message)
  }
}

describe(AbstractUserPrompt.name, () => {
  it('should start with the type, the message and the name "value"', () => {
    expect(new TestPrompt('Name?').getData()).toEqual({ type: 'text', name: 'value', message: 'Name?' })
  })

  it('should not show its data as a property', () => {
    expect(Object.keys(new TestPrompt('Name?'))).toEqual([])
  })

  it('should set the name, the state callback and the streams', () => {
    const onState = () => {}
    const stdin = new PassThrough()
    const stdout = new PassThrough()
    const prompt = new TestPrompt('Name?').name('user').onState(onState).stdin(stdin).stdout(stdout)
    expect(prompt.getData()).toEqual({ type: 'text', name: 'user', message: 'Name?', onState, stdin, stdout })
  })

  it('should return a copy of its data', () => {
    const prompt = new TestPrompt('Name?')
    prompt.getData().message = 'Changed?'
    expect(prompt.getData().message).toBe('Name?')
  })

  it('should merge the given data into its own', () => {
    const prompt = new TestPrompt('Name?').setData({ message: 'Age?', hint: 'In years' })
    expect(prompt.getData()).toEqual({ type: 'text', name: 'value', message: 'Age?', hint: 'In years' })
  })

  it('should return itself from every setter', () => {
    const prompt = new TestPrompt('Name?')
    expect(prompt.name('user')).toBe(prompt)
    expect(prompt.onState(() => {})).toBe(prompt)
    expect(prompt.stdin(undefined)).toBe(prompt)
    expect(prompt.stdout(undefined)).toBe(prompt)
    expect(prompt.setData({})).toBe(prompt)
  })

  describe('clone', () => {
    it('should create a prompt of the same class with the same data', () => {
      const prompt = new TestPrompt('Name?').name('user')
      const clone = prompt.clone()
      expect(clone).toBeInstanceOf(TestPrompt)
      expect(clone).not.toBe(prompt)
      expect(clone.getData()).toEqual(prompt.getData())
    })

    it('should not share its data with the original', () => {
      const prompt = new TestPrompt('Name?').setData({ choices: [{ title: 'a' }] })
      const clone = prompt.clone()
      clone.name('other')
      const [choice] = clone.getData().choices as Choice[]
      choice.title = 'changed'
      expect(prompt.getData()).toEqual({
        type: 'text',
        name: 'value',
        message: 'Name?',
        choices: [{ title: 'a' }],
      })
    })
  })

  describe('clone, of a prompt with streams', () => {
    it('should use the same streams as the original', () => {
      const stdin = new PassThrough()
      const stdout = new PassThrough()
      const data = new TestPrompt('Name?').stdin(stdin).stdout(stdout).clone().getData()
      expect(data.stdin).toBe(stdin)
      expect(data.stdout).toBe(stdout)
    })
  })

  describe('clone, of a subclass with fields of its own', () => {
    class TaggedPrompt extends TestPrompt {
      tags: string[] = []

      tagged(tags: string[]) {
        this.tags = tags
        return this
      }
    }

    it('should carry them over as they are', () => {
      const tags = ['first']
      const clone = new TaggedPrompt('Name?').tagged(tags).clone()
      expect(clone).toBeInstanceOf(TaggedPrompt)
      expect(clone.tags).toBe(tags)
      expect(clone.getData()).toEqual({ type: 'text', name: 'value', message: 'Name?' })
    })
  })

  describe('run', () => {
    it('should return the answer', async () => {
      prompts.inject(['Ann'])
      expect(await new TestPrompt('Name?').run()).toBe('Ann')
    })

    it('should return the answer under any name', async () => {
      prompts.inject(['Ann'])
      expect(await new TestPrompt('Name?').name('user').run()).toBe('Ann')
    })

    it('should pass the answer on under its name', async () => {
      const onSubmit = vi.fn()
      prompts.inject(['Ann'])
      await new TestPrompt('Name?').name('user').run({ onSubmit })
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'user' }), 'Ann', { user: 'Ann' })
    })

    it('should pass the options on to prompts', async () => {
      const onSubmit = vi.fn()
      prompts.inject(['Ann'])
      await new TestPrompt('Name?').run({ onSubmit })
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ message: 'Name?' }), 'Ann', { value: 'Ann' })
    })
  })
})
