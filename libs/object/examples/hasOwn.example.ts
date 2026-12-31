import { hasOwn } from '../src/hasOwn'

const LABELS = { on: 'On', off: 'Off' } as const

const labelOf = (word: string) => {
  return hasOwn(LABELS, word) ? LABELS[word] : word
}

labelOf('on') // 'On'
labelOf('toString') // 'toString'
