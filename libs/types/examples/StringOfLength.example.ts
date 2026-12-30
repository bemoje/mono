import type { StringOfLength } from '../src/types/StringOfLength'

// 'ab'
const short: StringOfLength<'ab' | 'abc', 2> = 'ab'
console.log(short)
