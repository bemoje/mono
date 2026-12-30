import { bindArgs } from '../src/bindArgs'

const withoutAC = bindArgs(
  (a: string, b: number, c: boolean) => {
    return [a, b, c]
  },
  { 0: 'x', 2: true }
)

withoutAC(1) // ['x', 1, true]
