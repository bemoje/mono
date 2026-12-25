/**
 * What a task file, a state's file and a task's function import of the tool: declaring a task and a state, a task's
 * parser, and what a running task may tell the run or ask of it. Kept small, so that a declaration loads fast; a
 * repository's own runner imports ./runner.ts.
 */
export { defineTask, type AnyTask, type Task, type DependencyMaker, type Dependency, type FileGlobs } from './task'
export {
  defineState,
  whenChanged,
  type AnyState,
  type State,
  type StateKind,
  type StateKindDeclaration,
  type StateReading,
} from './defineState'
export {
  plainParser,
  noArgumentsParser,
  type TaskParser,
  type ParseOutcome,
  type OptionDefinition,
  type PositionalDefinition,
} from './parser'
export { cliCommandParser, type CliCommandShape } from './commandParser'
export type { PlainData, TaskArguments, TaskResult } from './plainData'
export { taskStopSignal, reportStateChange } from './runningTask'
