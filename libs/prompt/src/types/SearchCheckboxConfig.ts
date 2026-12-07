import type { Choice } from '@inquirer/core/list'

/** What `searchCheckbox` is given. */
export interface SearchCheckboxConfig<Value> {
  /** the question */
  message: string
  /** values, whose names are themselves as strings, or choices; one with `checked` is checked from the start */
  choices: ReadonlyArray<Value | (Choice<Value> & { checked?: boolean })>
  /** how many choices are shown at once; 10 by default */
  pageSize?: number
  /** whether submitting nothing checked is refused */
  required?: boolean
}
