import { AutocompleteMultiselectPrompt } from './AutocompleteMultiselectPrompt'
import { AutocompletePrompt } from './AutocompletePrompt'
import { ConfirmPrompt } from './ConfirmPrompt'
import { DatePrompt } from './DatePrompt'
import { InvisiblePrompt } from './InvisiblePrompt'
import { ListPrompt } from './ListPrompt'
import { MultiselectPrompt } from './MultiselectPrompt'
import { NumberPrompt } from './NumberPrompt'
import { PasswordPrompt } from './PasswordPrompt'
import { SearchPrompt } from './SearchPrompt'
import { SelectPrompt } from './SelectPrompt'
import { TextPrompt } from './TextPrompt'
import { TogglePrompt } from './TogglePrompt'

function text(message: string) {
  return new TextPrompt(message)
}
function number(message: string) {
  return new NumberPrompt(message)
}
function confirm(message: string) {
  return new ConfirmPrompt(message)
}
function password(message: string) {
  return new PasswordPrompt(message)
}
function invisible(message: string) {
  return new InvisiblePrompt(message)
}
function list(message: string) {
  return new ListPrompt(message)
}
function toggle(message: string) {
  return new TogglePrompt(message)
}
function select(message: string) {
  return new SelectPrompt(message)
}
function multiselect(message: string) {
  return new MultiselectPrompt(message)
}
function autocomplete(message: string) {
  return new AutocompletePrompt(message)
}
function autocompleteMultiselect(message: string) {
  return new AutocompleteMultiselectPrompt(message)
}
function date(message: string) {
  return new DatePrompt(message)
}
function search(message: string) {
  return new SearchPrompt(message)
}

/**
 * Collection of factory functions for creating interactive terminal prompts.
 */
export const prompt = {
  text,
  number,
  confirm,
  password,
  invisible,
  list,
  toggle,
  select,
  multiselect,
  autocomplete,
  autocompleteMultiselect,
  date,
  search,
}

// export default prompt
