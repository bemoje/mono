import { ConfigFile } from '@bemoje/config/ConfigFile'
import type { Static } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import fs from 'fs-extra'
import { toError } from '@bemoje/fn/toError'

const BYTE_ORDER_MARK = /^\uFEFF/
const POSITION = /at position (\d+)/
// Where the message of the parser says where it is
const PLACE = /,? (?:in JSON )?at position \d+.*$/s
const UNEXPECTED_TOKEN = 'Unexpected token'

/** The config file of bfind: for one that is no JSON, the error says where, and what is often wrong. */
export class BfindConfigFile<Schema extends TSchema> extends ConfigFile<Schema> {
  override load(): Static<Schema> {
    try {
      return super.load()
    } catch (error) {
      const { cause } = toError(error)
      throw cause instanceof SyntaxError ? this.jsonError(cause) : toError(error)
    }
  }

  private jsonError(cause: SyntaxError): Error {
    const text = fs.readFileSync(this.filepath, 'utf8').replace(BYTE_ORDER_MARK, '')
    const lines = text.slice(0, offsetOf(cause.message, text)).split('\n')
    const place = `line ${lines.length}, column ${lines[lines.length - 1].length + 1}`
    return new Error(
      `${this.filepath} is no JSON at ${place}: ${cause.message.replace(PLACE, '')}\n` +
        'A backslash in a JSON string is written twice (\\\\). Or save the preset with: bfind presets set <name> <words...>',
      { cause }
    )
  }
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
    return toError(error).message.startsWith(UNEXPECTED_TOKEN)
  }
}
