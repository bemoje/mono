// @reads devkit.config.json devkit.config.schema.json package.json

import { ConfigSchema } from './config'
import type { TObject } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getConfigFile } from './config'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'

/**
 * A schema as devkit.config.schema.json has it, for the editor (the `$schema` of devkit.config.json): without the
 * defaults, which name what the repo has now (its version of yarn, the built-in templates), and with no key beside the
 * ones that an object names, so that a misspelt key is an error too. TypeBox's own marks (symbol keys) stay, so that
 * TypeBox can check a value against it; JSON leaves them out.
 */
function editorSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) {
    return schema.map(editorSchema)
  }
  if (!schema || typeof schema !== 'object') {
    return schema
  }
  const { default: _default, ...rest } = schema as Record<string | symbol, unknown>
  const result: Record<string | symbol, unknown> = Object.fromEntries(
    Object.entries(rest).map(([key, value]) => [key, editorSchema(value)])
  )
  for (const symbol of Object.getOwnPropertySymbols(schema)) {
    result[symbol] = (schema as Record<symbol, unknown>)[symbol]
  }
  if (result.type === 'object' && Object.keys(result.properties ?? {}).length) {
    result.additionalProperties = false
  }
  return result
}

describe('devkit.config.schema.json', () => {
  const root = getRepoRootDirpath()
  const config = fs.readJsonSync(upath.join(root, 'devkit.config.json'))
  const schema = editorSchema(ConfigSchema) as TObject
  schema.properties = { $schema: Type.String(), ...schema.properties }

  it('should be ConfigSchema, as the editor takes it: when this fails, write what it expects into the file', () => {
    expect(fs.readJsonSync(upath.join(root, 'devkit.config.schema.json'))).toEqual(
      JSON.parse(JSON.stringify(schema))
    )
  })

  it("should pass the repo's devkit.config.json, which names it", () => {
    expect(config.$schema).toBe('./devkit.config.schema.json')
    expect([...Value.Errors(schema, config)]).toEqual([])
  })

  it('should fail a misspelt key and a wrong value', () => {
    expect(Value.Check(schema, { ...config, templat: {} })).toBe(false)
    expect(Value.Check(schema, { ...config, templates: { ...config.templates, commands: 5 } })).toBe(false)
  })
})

describe('config', () => {
  it('should export ConfigSchema as a TypeBox schema', () => {
    expect(ConfigSchema).toBeDefined()
    expect(ConfigSchema.type).toBe('object')
    expect(ConfigSchema.properties).toHaveProperty('templates')
  })

  describe(getConfigFile.name, () => {
    it('should give the config file in the repo root', () => {
      expect(getConfigFile().filepath).toBe(upath.join(getRepoRootDirpath(), 'devkit.config.json'))
      expect(getConfigFile()).toHaveProperty('load')
    })

    it('should give the same config file each time', () => {
      expect(getConfigFile()).toBe(getConfigFile())
    })
  })
})
