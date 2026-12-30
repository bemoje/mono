import { NumberFormatter } from '../src/NumberFormatter'

const formatter = new NumberFormatter(2)

formatter.format(1234.56) // '1,234.56'
formatter.parse('1,234.56') // 1234.56

NumberFormatter.defineLocale('fr', ' ', ',')
formatter.locale('fr').format(1234.56) // '1 234,56'
