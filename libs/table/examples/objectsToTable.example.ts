import { objectsToTable } from '../src/objectsToTable'

// [['a', 'b'], [1, ''], [2, 3]]
objectsToTable([{ a: 1 }, { a: 2, b: 3 }], { emptyCell: '' })
