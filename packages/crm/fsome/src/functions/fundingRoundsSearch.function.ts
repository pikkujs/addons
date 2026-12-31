import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { SearchInput, SearchOutput } from '../fsome.types.js'

export const fundingRoundsSearch = pikkuSessionlessFunc({
  description: 'Search funding rounds by company, type, amount or date',
  input: SearchInput,
  output: SearchOutput,
  func: async ({ fsome }, data) => fsome.search('funding_rounds', data),
})
