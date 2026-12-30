import { sortBy } from '../src/sortBy'

const users = [
  { name: 'Ann', age: 31 },
  { name: 'Ann', age: 52 },
  { name: 'Aage', age: 7 },
]

// By name, and of the same name the oldest first
sortBy(users, 'name', {
  by: (user) => {
    return user.age
  },
  numeric: true,
  descending: true,
})
