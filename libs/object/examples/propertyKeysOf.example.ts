import { propertyKeysOf } from '../src/propertyKeysOf'

class Animal {
  eat() {}
}
class Dog extends Animal {
  name = 'Rex'
  bark() {}
}

// ['name', 'bark', 'eat']
propertyKeysOf(new Dog(), {
  type: 'string',
  chain: true,
  ignore: propertyKeysOf(Object.prototype),
})
