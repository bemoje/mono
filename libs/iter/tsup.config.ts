import base from '../../tsup.config.base.ts'
import { defineConfig } from 'tsup'

// What this lib builds differently from the base goes after it
export default defineConfig({ ...base })
