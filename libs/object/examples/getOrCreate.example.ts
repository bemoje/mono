import { getOrCreate } from '../src/getOrCreate'

const namesByTeam = new Map<string, string[]>()

getOrCreate(namesByTeam, 'red', () => {
  return []
}).push('Ann')

console.log(namesByTeam) // Map { 'red' => ['Ann'] }
