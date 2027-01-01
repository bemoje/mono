// At the end: the message may quote the text, which can say the same
const POSITION = /at position (\d+)(?: \(line \d+ column \d+\))?$/
// Where the message of the parser says where it is, or quotes the text there
const PLACE = /(?:,? (?:in JSON )?at position \d+|, (?:\.{3})?").*$/s
const UNEXPECTED_TOKEN = 'Unexpected token'

/** Where the text is no JSON, and why, as `'at line 2, column 5: Bad escaped character'`: by the error of its parse. */
export function describeJsonError(text: string, { message }: SyntaxError): string {
  const lines = text.slice(0, offsetOf(message, text)).split('\n')
  const column = lines[lines.length - 1].length + 1
  return `at line ${lines.length}, column ${column}: ${message.replace(PLACE, '')}`
}

// The parser says it of some errors only: of an end too soon it is the end
function offsetOf(message: string, text: string): number {
  const position = POSITION.exec(message)?.[1]
  if (position !== undefined) {
    return Number(position)
  }
  return message.startsWith(UNEXPECTED_TOKEN) ? offsetOfUnexpectedToken(text) : text.length
}

// The last character of the shortest start of the text that has it
function offsetOfUnexpectedToken(text: string): number {
  let shortest = 1
  let longest = text.length
  while (shortest < longest) {
    const middle = Math.floor((shortest + longest) / 2)
    if (hasUnexpectedToken(text.slice(0, middle))) {
      longest = middle
    } else {
      shortest = middle + 1
    }
  }
  return shortest - 1
}

function hasUnexpectedToken(text: string): boolean {
  try {
    JSON.parse(text)
    return false
  } catch (error) {
    return (error as Error).message.startsWith(UNEXPECTED_TOKEN)
  }
}
