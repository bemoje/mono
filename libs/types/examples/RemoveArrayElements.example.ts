import type { RemoveArrayElements } from '../src/types/RemoveArrayElements'

// [2, 4]
const even: RemoveArrayElements<[1, 2, 3, 4], 0 | 2> = [2, 4]
console.log(even)
