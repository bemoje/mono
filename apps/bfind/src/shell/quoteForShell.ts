import type { Shell } from './Shell'

type Quoting = { plain: RegExp; quote: RegExp; escapedQuote: string }

const QUOTING: Readonly<Record<Shell, Quoting>> = {
  powershell: {
    // Else it cuts a flag with a colon or a dot in it in two, makes a list at a
    // comma, and may read a word that starts with a digit as a number
    plain: /^(?:--?[a-z][a-z-]*|[./+]*[a-z][\w./:@%+=-]*)$/i,
    // It takes a curly single quote for a straight one
    quote: /['\u2018-\u201B]/g,
    escapedQuote: '$&$&',
  },
  bash: { plain: /^[\w./:@%+=,-]+$/, quote: /'/g, escapedQuote: `'\\''` },
}

/** The word as the shell reads it back, whatever it holds: in single quotes, where nothing is code, unless it is plain. */
export function quoteForShell(word: string, shell: Shell): string {
  const { plain, quote, escapedQuote } = QUOTING[shell]
  return plain.test(word) ? word : `'${word.replace(quote, escapedQuote)}'`
}
