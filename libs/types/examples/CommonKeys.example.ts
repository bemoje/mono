import type { CommonKeys } from '../src/types/CommonKeys'

// 'a'[]
const keys: CommonKeys<[{ a: 1; b: 2 }, { a: 1; c: 3 }]> = ['a']
console.log(keys)
