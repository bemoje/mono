import { KINDS } from './KINDS'
import { kindOf } from './kindOf'

/** The keys of each plain object in the array that the function `name` was given. */
export function keysOfEach(name: string, helper: object, collection: object): string[][] {
  kindOf(name, helper, collection, [KINDS.array])
  return Array.from(collection as object[], (object) => {
    kindOf(`The array of ${name}`, helper, object, [KINDS.object])
    return Object.keys(object)
  })
}
