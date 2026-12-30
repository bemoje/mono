import { BfindConfigFile } from '../src/BfindConfigFile'
import { Type } from '@sinclair/typebox'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from './helpers/makeTempDir'

const HINT = String.raw`A backslash in a JSON string is written twice (\\). Or save the preset with: bfind presets set <name> <words...>`

describe(BfindConfigFile.name, () => {
  const root = makeTempDir('BfindConfigFile')
  afterAll(() => {
    return fs.rmSync(root, { recursive: true, force: true })
  })

  // One config file a test: there is one instance a path
  let files = 0
  const configOf = (text: string) => {
    const filepath = `${root}/config${files++}.json`
    fs.writeFileSync(filepath, text)
    const schema = Type.Object({ name: Type.String({ default: '' }) })
    return new BfindConfigFile(schema, filepath)
  }

  const errorOf = (text: string): string => {
    const config = configOf(text)
    try {
      config.load()
    } catch (error) {
      return (error as Error).message.replace(config.filepath, 'FILE')
    }
    throw new Error(`It loaded: ${text}`)
  }

  describe(BfindConfigFile.prototype.load.name, () => {
    it('should say the line and column of what is no JSON, and how a backslash is written', () => {
      expect(errorOf('{\n  "name": "a\\sb"\n}')).toBe(
        `FILE is no JSON at line 2, column 14: Bad escaped character\n${HINT}`
      )
      // A byte order mark is no column
      expect(errorOf('\uFEFF{"name" 1}')).toContain('is no JSON at line 1, column 9: ')
    })

    it('should say the line and column where the parser says none', () => {
      expect(errorOf('{\n  "name": x\n}')).toBe(
        `FILE is no JSON at line 2, column 11: Unexpected token 'x'\n${HINT}`
      )
      expect(errorOf('{\n  "name":')).toBe(
        `FILE is no JSON at line 2, column 10: Unexpected end of JSON input\n${HINT}`
      )
    })

    it('should fail as ever for a config that is JSON and not valid', () => {
      const message = errorOf('{ "name": 1 }')
      expect(message).not.toContain('is no JSON')
      expect(message).not.toContain(HINT)
    })
  })
})
