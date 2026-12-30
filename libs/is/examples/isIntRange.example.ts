import { isIntRange } from '../src/isIntRange'

isIntRange([1, 2]) // true
isIntRange([1, 1]) // true
isIntRange([2, 1]) // false
isIntRange([1, 2, 3]) // false
