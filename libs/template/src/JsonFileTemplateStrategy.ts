import type { Static } from '@sinclair/typebox'
import type { TObject } from '@sinclair/typebox'
import type { TemplateStrategy } from './types/TemplateStrategy'
import { Type } from '@sinclair/typebox'

/** A string, with the colon after it when it is a key, or the start or end of an object. */
const KEY_OR_BRACE = /"[^"]*"\s*(:?)|[{}]/g

/**
 * Template strategy for handling JSON file templates with structured object schemas.
 *
 * Converts structured objects to formatted JSON strings and parses JSON strings
 * back to typed objects. Uses pretty-printing with 2-space indentation for
 * human-readable output. A value is always put in as text: it cannot change the structure of the JSON.
 *
 * @template Schema - Object schema type extending TObject, defaults to empty object
 */
export class JsonFileTemplateStrategy<Schema extends TObject = TObject> implements TemplateStrategy<Schema> {
  readonly templateSchema: Schema

  /**
   * Creates a JSON file template strategy with optional schema validation.
   *
   * @param templateSchema - TypeBox object schema for template validation.
   *                        Defaults to empty object schema if not provided.
   */
  constructor(templateSchema?: Schema) {
    this.templateSchema = templateSchema ?? (Type.Object({}) as Schema)
  }

  /**
   * Converts a template object to pretty-printed JSON string.
   */
  templateToString(template: Static<Schema>): string {
    return JSON.stringify(template, null, 2)
  }

  /**
   * Escapes a value for its place inside a JSON string, where every placeholder of a JSON template is.
   */
  escapeValue(value: string): string {
    return JSON.stringify(value).slice(1, -1)
  }

  /**
   * Parses JSON string back to typed object conforming to schema.
   *
   * @throws {Error} When an object has the same key twice, as when a placeholder in a key renders a key that is there
   */
  render(populated: string): Static<Schema> {
    const rendered = JSON.parse(populated)
    assertNoDuplicateKeys(populated)
    return rendered
  }
}

/** `JSON.parse` lets the last of two equal keys replace the first without a word. */
function assertNoDuplicateKeys(validJson: string) {
  const keysOfOpenObjects: Set<string>[] = []
  // with these two escapes as code points, a double quote is only the start or end of a string
  const json = validJson.replaceAll('\\\\', '\\u005c').replaceAll('\\"', '\\u0022')
  for (const [token, colon] of json.matchAll(KEY_OR_BRACE)) {
    if (token === '{') {
      keysOfOpenObjects.push(new Set())
    } else if (token === '}') {
      keysOfOpenObjects.pop()
    } else if (colon) {
      const key = JSON.parse(token.slice(0, -1))
      // there is one: a key of valid JSON is in an object
      const keys = keysOfOpenObjects.at(-1)!
      if (keys.has(key)) {
        throw new Error(`Rendered JSON has the same key twice in one object: ${JSON.stringify(key)}`)
      }
      keys.add(key)
    }
  }
}
