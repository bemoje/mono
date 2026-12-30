import type { Choice } from '@inquirer/core/list'

/**
 * A choice of a prompt of inquirer, or a value as one: inquirer tells them apart by a value property, as this
 * does.
 */
export function asChoice<Value, Given extends Choice<Value> = Choice<Value>>(choice: Value | Given): Given {
  return typeof choice === 'object' && choice !== null && 'value' in choice
    ? (choice as Given)
    : ({ value: choice } as Given)
}
