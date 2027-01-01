import type { Config } from '../../src/config'
import { Value } from '@sinclair/typebox/value'
import { ownSettings } from '../../src/config'
import { Type } from '@sinclair/typebox'

/**
 * A config for a test, the same on every OS: the defaults, but nothing ignored, case ignored and the PATH not
 * indexed, with what the test sets.
 */
export function testConfig(settings: Partial<Config> = {}): Config {
  return {
    ...(Value.Default(Type.Object(ownSettings), {}) as Config),
    presets: {},
    rootdirs: [],
    rootdirsIncludePATH: false,
    ignoreDirpathsGlob: [],
    ignoreDirnamesGlob: [],
    caseInsensitive: true,
    ...settings,
  }
}
