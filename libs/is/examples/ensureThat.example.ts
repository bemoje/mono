import { ensureThat } from '../src/ensureThat'

ensureThat(42, Number.isInteger) // 42

const isPositive = (n: number) => {
  return n > 0 || 'Must be positive'
}

try {
  ensureThat(-3.142, [Number.isInteger, isPositive])
} catch (error) {
  console.log((error as Error).cause) // { isInteger: false, isPositive: 'Must be positive' }
}
