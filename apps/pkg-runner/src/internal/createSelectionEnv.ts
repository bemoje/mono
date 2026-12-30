import { SELECTION_VARIABLE } from './SELECTION_VARIABLE'

// As JSON, which keeps any name whole and escapes what no variable can hold
export function createSelectionEnv(selection: readonly string[]): Record<string, string> {
  return { [SELECTION_VARIABLE]: JSON.stringify(selection) }
}
