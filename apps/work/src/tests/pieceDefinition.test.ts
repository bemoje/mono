import { describe } from 'vitest'
import { it } from 'vitest'
import { readDefinition } from '../pieces/pieceDefinition'

describe(readDefinition.name, () => {
  it.todo('should read the reviews, and each task with its title, model and split reason')
  it.todo('should read no review when neither review line is there')
  it.todo('should read the one review line that is there, and no for the other')
  it.todo('should read a review line in any case, and the first of two that say different things')
  it.todo('should give a problem for a review line that says neither yes nor no, as the blank plan does')
  it.todo('should give no definition for a plan with no task line')
  it.todo('should give a problem for a task with no model, also the blank plan line (<model>)')
  it.todo('should give a problem for a task after the first with no split reason')
  it.todo('should give a problem for a split reason other than model or scope, and for one on the first task')
  it.todo('should give a problem for tasks not numbered 1 to N in order')
  it.todo('should read four tasks as a definition')
  it.todo('should read no line of the head inside a fenced code block')
  it.todo('should give every problem at once, each in a line that says the form')
})
