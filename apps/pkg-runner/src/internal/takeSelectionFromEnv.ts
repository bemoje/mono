import { isStringArray } from '@bemoje/is/isStringArray'
import { SELECTION_VARIABLE } from './SELECTION_VARIABLE'
import { tryCatch } from '@bemoje/fn/tryCatch'

/** Also removes it, so that no script that is run gets it. */
export function takeSelectionFromEnv(): string[] {
  const json = process.env[SELECTION_VARIABLE] ?? '[]'
  delete process.env[SELECTION_VARIABLE]
  const selection = tryCatch(() => {
    return JSON.parse(json) as unknown
  })
  return isStringArray(selection) ? selection : []
}
