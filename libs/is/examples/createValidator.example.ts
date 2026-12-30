import { createValidator } from '../src/createValidator'

const isSwitch = createValidator(function isSwitch(input: string): input is 'on' | 'off' {
  return input === 'on' || input === 'off'
})

isSwitch('on') // true
isSwitch.error('up') // TypeError: Expected: isSwitch. Got: up.

const input: string = 'off'
if (isSwitch.guard(input)) {
  console.log(input) // typed 'on' | 'off'
}

// Throws the error for an input that is not valid
isSwitch.ensure('on') // 'on', typed 'on' | 'off'
