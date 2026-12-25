/**
 * What happens in the work, as typed events: what an event of each type holds, made from the one table of each type's
 * fields (./eventFields.ts), which also checks an event and gives `yarn work event` its options.
 * ../database/eventsTable.ts keeps them.
 */
import type { BaseFields } from './eventFields'
import type { EventField } from './eventFields'
import type { EventFields } from './eventFields'
import type { FieldsOfType } from './eventFields'
import type { OldStep } from '../works/oldForms'

/** Who records an event: a hook, Claude in the main checkout, a sub agent in a worktree of its own, the owner on the site. */
export const EVENT_WRITERS = ['hook', 'lead', 'agent', 'owner'] as const
/** What a question is: a choice, or something only the owner can do or confirm. */
export const QUESTION_KINDS = ['decision', 'action'] as const
/** How a work or a task may end. */
export const CLOSE_OUTCOMES = ['done', 'given-up'] as const
export type CloseOutcome = (typeof CLOSE_OUTCOMES)[number]
/** How a `settled` says a thing ended. */
export const SETTLED_HOWS = ['answered', 'done', 'dropped', 'made-a-law', 'refused'] as const
export type SettledHow = (typeof SETTLED_HOWS)[number]
/** What an owner's yes that `yarn work` asks for by itself approves: the work done in a work, its owner review. */
export const OWNER_APPROVALS = ['review'] as const
export type OwnerApproval = (typeof OWNER_APPROVALS)[number]
/** The gates whose pass is recorded, each running what the one before it runs, and more. */
export const GATES = ['precommit', 'prepush', 'prepublish'] as const
export type Gate = (typeof GATES)[number]

export type EventType = keyof FieldsOfType

/** An event before it is written: no id and no time, and a question may have no number yet. */
export type NewEvent = { [Type in EventType]: NewEventOf<Type> }[EventType]

/** An event as written. */
export type WrittenEvent = { [Type in EventType]: WrittenEventOf<Type> }[EventType]

/** An event of `Type` before it is written: its type, the fields every event may have, and its own. */
type NewEventOf<Type extends EventType> = Flat<
  { readonly type: Type } & Omit<ValuesOf<BaseFields>, keyof FieldsOfType[Type]> & ValuesOf<FieldsOfType[Type]>
>

/** An event of `Type` as written: given its id and time. */
type WrittenEventOf<Type extends EventType> = Flat<Stamp & NewEventOf<Type> & OldFieldsOf<Type>>

/** What writing an event gives it. */
interface Stamp {
  /** `<milliseconds since 1970>-<8 hex digits>`: in order of time, never the same twice. */
  readonly id: string
  /** The time, as ISO text. */
  readonly at: string
}

/**
 * By hand, as the table cannot say it: fields an old event holds that no new one may have (../works/oldForms.ts). A
 * `work-opened`'s design and plan, as paths from the main checkout, and which of its plan's builds were its own; a
 * `subtask-done`'s later subtask, named by a word.
 */
type OldFieldsOf<Type extends EventType> = Type extends 'work-opened'
  ? { readonly design?: string; readonly plan?: string; readonly tasks?: readonly number[] }
  : Type extends 'subtask-done'
    ? { readonly step?: OldStep }
    : unknown

/** The values of `Fields`, as an object: a required field's always there, an optional one's may be missing. */
type ValuesOf<Fields extends EventFields> = Readonly<
  Pick<ValueByName<Fields>, RequiredNames<Fields>> & Partial<Omit<ValueByName<Fields>, RequiredNames<Fields>>>
>

/** The value of each field of `Fields`. */
type ValueByName<Fields extends EventFields> = { [Name in keyof Fields]: FieldValue<Fields[Name]> }

/** The names of the required fields of `Fields`. */
type RequiredNames<Fields extends EventFields> = {
  [Name in keyof Fields]: Fields[Name] extends { readonly required: true } ? Name : never
}[keyof Fields]

/** The value of `Field`: for a text that names its values one of them, as `checkedEvent` checks, else any of its kind. */
type FieldValue<Field extends EventField> = Field extends {
  readonly kind: 'text'
  readonly values: readonly (infer Value)[]
}
  ? Value
  : ValueOfKind[Field['kind']]

/** The value a field of each kind holds. */
interface ValueOfKind {
  readonly text: string
  readonly number: number
  readonly texts: readonly string[]
  readonly numbers: readonly number[]
}

/** `T` as one object, so a hover or an error shows its fields and not the types it was made of. */
type Flat<T> = { [Key in keyof T]: T[Key] } & {}
