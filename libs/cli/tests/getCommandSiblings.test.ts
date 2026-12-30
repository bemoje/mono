import type { ICommand } from '../src/types/ICommand'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCommandSiblings } from '../src/getCommandSiblings'
import { it } from 'vitest'

function mockCmd(name: string, parent: ICommand | undefined, commands: ICommand['commands']): ICommand {
  return { name, parent, commands } as unknown as ICommand
}

describe(getCommandSiblings.name, () => {
  it('should return empty array when there is no parent', () => {
    const child1 = mockCmd('child1', undefined, {})
    expect(getCommandSiblings(child1)).toEqual([])
  })

  it('should return empty array when there are no siblings', () => {
    const root = mockCmd('root', undefined, {})
    const child1 = mockCmd('child1', root, {})
    root.commands = { child1 }
    expect(getCommandSiblings(child1)).toEqual([])
  })

  it('should return a commands siblings but not the command itself', () => {
    const root = mockCmd('root', undefined, {})
    const child1 = mockCmd('child1', root, {})
    const child2 = mockCmd('child2', root, {})
    root.commands = { child1, child2 }
    expect(getCommandSiblings(child1)).toEqual([child2])
  })
})
