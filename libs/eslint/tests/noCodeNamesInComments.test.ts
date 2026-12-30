import { describe } from 'vitest'
import { it } from 'vitest'
import { noCodeNamesInComments } from '../src/noCodeNamesInComments'

describe('no-code-names-in-comments', () => {
  it.todo(
    'should refuse a name in backticks that is alone, joined by a dot or called, with arguments, with new and with await'
  )
  it.todo(
    'should refuse a word shaped like a name outside backticks: with a capital inside, with an underscore, joined by a dot, called'
  )
  it.todo('should refuse the path of a file and of a folder, and the name of a file, in backticks and outside')
  it.todo('should refuse a link to code, also by a see tag, and let the link to the example stand')
  it.todo('should refuse an IP address of either version, and let a version and a time stand')
  it.todo('should refuse a member of this')
  it.todo('should refuse a call with type arguments, a private member by its mark and a method after a dot')
  it.todo('should name what is before the first call, and let a computed member stand')
  it.todo(
    'should let a parameter and a type parameter of the declaration stand in backticks, and refuse one that is not there or is outside backticks'
  )
  it.todo(
    'should let the parameters beside a parameter stand, those of a function in a constant and of a type of a function'
  )
  it.todo('should let a keyword, a built-in and a member of one stand, in backticks and outside')
  it.todo('should refuse a name that is a keyword only alone, when it is called or has a member')
  it.todo('should let a literal, an expression and a command in backticks stand, and a fenced block')
  it.todo('should let a web address, an email address, a path outside the project and a pattern of files stand')
  it.todo('should let an abbreviation, a unit, a plural in brackets and an order of growth stand')
  it.todo('should let the name after a param tag stand, and not read an example')
  it.todo('should let a name of the option allow stand as a whole word only, case included')
  it.todo('should not check a directive')
  it.todo('should report each name of a comment once, in one report at its first line')
})
