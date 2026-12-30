import type { AllKeys } from '../src/types/AllKeys'

// ('a' | 'b' | 'c')[]
const keys: AllKeys<[{ a: 1; b: 2 }, { a: 1; c: 3 }]> = ['a', 'b', 'c']
console.log(keys)
