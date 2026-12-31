import type { OptionalKeysOf } from 'type-fest'
import type { Resume } from '../src/types/Resume'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import schema from '../resume.schema.json' with { type: 'json' }

/** The names and JSON types of a value, the name of an optional property ending in `?`. */
type ShapeOf<T> = T extends string
  ? 'string'
  : T extends (infer Item)[]
    ? [ShapeOf<Item>]
    : T extends object
      ? {
          [Key in keyof T as Key extends OptionalKeysOf<T> ? `${Key & string}?` : Key]-?: ShapeOf<
            NonNullable<T[Key]>
          >
        }
      : never

// The compiler fails on a property that this and `Resume` do not both have, or that only one has as optional
const RESUME_SHAPE: Readonly<ShapeOf<Resume>> = {
  'basics': {
    'name': 'string',
    'headline': 'string',
    'image': 'string',
    'websites?': ['string'],
    'email': 'string',
    'phone': 'string',
    'summary?': 'string',
    'topSkills?': ['string'],
    'location': { 'city': 'string', 'region?': 'string', 'countryCode': 'string' },
    'social': [{ network: 'string', username: 'string', url: 'string' }],
  },
  'work?': [
    {
      'name': 'string',
      'location?': 'string',
      'position': 'string',
      'startDate': 'string',
      'endDate': 'string',
      'duration?': 'string',
      'summary?': 'string',
      'highlights?': ['string'],
      'skills?': ['string'],
      'mediaLinks?': [{ 'title': 'string', 'url': 'string', 'description?': 'string' }],
      'companyMediaLinks?': [{ 'title': 'string', 'url': 'string', 'description?': 'string' }],
      'logoUrl?': 'string',
    },
  ],
  'education?': [
    {
      'name': 'string',
      'area?': 'string',
      'studyType?': 'string',
      'startDate': 'string',
      'endDate': 'string',
      'courses?': ['string'],
      'skills?': ['string'],
      'mediaLinks?': [{ 'title': 'string', 'url': 'string', 'description?': 'string' }],
      'logoUrl?': 'string',
    },
  ],
  'projects?': [
    {
      'name': 'string',
      'description?': 'string',
      'highlights?': ['string'],
      'skills?': ['string'],
      'startDate': 'string',
      'endDate': 'string',
      'roles?': ['string'],
      'entity?': 'string',
      'type?': 'string',
      'url?': 'string',
      'mediaLinks?': [{ 'title': 'string', 'url': 'string', 'description?': 'string' }],
      'logoUrl?': 'string',
    },
  ],
  'languages?': [{ language: 'string', fluency: 'string' }],
  'recommendations?': [
    { 'name': 'string', 'headline': 'string', 'date': 'string', 'relationship': 'string', 'logoUrl?': 'string' },
  ],
  'skills?': [{ 'name': 'string', 'associations?': ['string'] }],
}

type SchemaNode = {
  type: string
  properties?: Record<string, SchemaNode>
  required?: string[]
  items?: SchemaNode
}

describe('resume.schema.json', () => {
  it('should describe the properties of Resume, their types and which are required', () => {
    expect(shapeOfSchema(schema as SchemaNode)).toStrictEqual(RESUME_SHAPE)
  })
})

function shapeOfSchema({ type, items, properties = {}, required = [] }: SchemaNode): unknown {
  if (type === 'array') {
    // an array of this schema always says what its items are
    return [shapeOfSchema(items!)]
  }
  if (type !== 'object') {
    return type
  }
  expect(Object.keys(properties)).toEqual(expect.arrayContaining(required))
  return Object.fromEntries(
    Object.entries(properties).map(([name, node]) => {
      return [required.includes(name) ? name : `${name}?`, shapeOfSchema(node)]
    })
  )
}
