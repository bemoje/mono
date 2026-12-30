import { rexec } from '../src/rexec'

// [
//   { index: 9, lastIndex: 10, location: [1, 9], groups: { vowel: 'a' }, match: 'a' },
//   { index: 14, lastIndex: 15, location: [1, 14], groups: { vowel: 'a' }, match: 'a' },
// ]
rexec(/(?<vowel>a)/g, 'Anthony wants a cup.')
