import { runSelf } from '../src/runSelf'

if (process.argv[2] === 'index') {
  console.log('Indexed.')
} else {
  // The same script again, with an argument of its own
  const { stdout } = await runSelf(['index'])
  console.log(stdout)
}
