import { View } from '../View'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(View.name, () => {
  it('should give back the target it was created with', () => {
    const target = { a: 1 }
    expect(new View(target).target).toBe(target)
  })

  it('should not list the target among its own enumerable string keys', () => {
    expect(Object.keys(new View({ a: 1 }))).toEqual([])
  })

  it('should say the name of its class to Object.prototype.toString, also of a class that extends it', () => {
    class Lens extends View<object> {}
    expect(Object.prototype.toString.call(new View({}))).toBe('[object View]')
    expect(Object.prototype.toString.call(new Lens({}))).toBe('[object Lens]')
  })
})
