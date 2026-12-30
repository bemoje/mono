import { StringTemplateStrategy } from '@bemoje/template/StringTemplateStrategy'
import { Template } from '../src/Template'
import { Type } from '@sinclair/typebox'

const template = new Template({
  strategy: new StringTemplateStrategy(),
  optionsSchema: Type.Object({
    name: Type.String({ default: 'World' }),
    greeting: Type.String({ default: 'Hello' }),
  }),
  template: '{{greeting}} {{name}}!',
})

template.render({ name: 'TypeScript' }) // 'Hello TypeScript!'
