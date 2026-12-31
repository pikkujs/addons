import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { SearchInput, SearchOutput } from '../fsome.types.js'

export const companiesSearch = pikkuSessionlessFunc({
  description: 'Search companies by name, industry, country, size, revenue or funding',
  input: SearchInput,
  output: SearchOutput,
  func: async ({ fsome }, data) => fsome.search('companies', data),
})
