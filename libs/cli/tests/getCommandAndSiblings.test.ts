import type { ICommand } from '../src/types/ICommand'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCommandAndSiblings } from '../src/getCommandAndSiblings'
import { it } from 'vitest'

function mockCmd(name: string, parent: ICommand | undefined, commands: ICommand['commands']): ICommand {
  return { name, parent, commands } as unknown as ICommand
}

describe(getCommandAndSiblings.name, () => {
  it('should return only the command itself when there is no parent', () => {
    const child1 = mockCmd('child1', undefined, {})
    expect(getCommandAndSiblings(child1)).toEqual([child1])
  })

  it('should return only the command itself when there are no siblings', () => {
    const root = mockCmd('root', undefined, {})
    const child1 = mockCmd('child1', root, {})
    root.commands = { child1 }
    expect(getCommandAndSiblings(child1)).toEqual([child1])
  })

  it('should return command and its siblings', () => {
    const root = mockCmd('root', undefined, {})
    const child1 = mockCmd('child1', root, {})
    const child2 = mockCmd('child2', root, {})
    root.commands = { child1, child2 }
    expect(getCommandAndSiblings(child1)).toEqual([child1, child2])
  })
})
