import type { RemoveArgument } from '../src/types/RemoveArgument'

type SetPart = (this: Date, part: string, value: number) => void

// (this: Date, value: number) => void
const setYear: RemoveArgument<SetPart, 0> = function (value) {
  this.setFullYear(value)
}
setYear.call(new Date(), 2000)
