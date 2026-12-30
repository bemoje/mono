import { walkObject } from '../src/walkObject'

for (const { propertyPath, value, isLeaf } of walkObject({ a: { b: [1] } })) {
  // 'a', then 'a.b', then the leaf 'a.b[0]'
  console.log(propertyPath, value, isLeaf)
}
