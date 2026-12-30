import type { ParametersWithout } from '../src/types/ParametersWithout'

type Handler = (a: string, b: number, c: boolean) => void

// [b: number]
const parameters: ParametersWithout<Handler, 0 | 2> = [1]
console.log(parameters)
