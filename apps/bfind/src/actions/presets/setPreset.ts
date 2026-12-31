import { checkedPresetWords } from './checkedPresetWords'
import { writePreset } from './writePreset'

/** Saves the words of a command line of a search as the preset of the name. Throws for what the command line would refuse. */
export function setPreset(name: string, words: string[]): void {
  writePreset(name, checkedPresetWords(words))
}
