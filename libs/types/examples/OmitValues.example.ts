import type { OmitValues } from '../src/types/OmitValues'

// { a: string; b?: number }
const known: OmitValues<{ a: string; b: number | null }, null> = { a: 'x' }
console.log(known)
