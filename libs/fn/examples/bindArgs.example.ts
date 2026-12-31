import { bindArgs } from '../src/bindArgs'

const withoutAC = bindArgs(
  (a: string, b: number, c: string) => {
    return [a, b, c]
  },
  { 0: 'x', 2: 'y' }
)

withoutAC(1) // ['x', 1, 'y']
