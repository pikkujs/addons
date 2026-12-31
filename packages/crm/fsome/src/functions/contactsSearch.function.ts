import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { SearchInput, SearchOutput } from '../fsome.types.js'

export const contactsSearch = pikkuSessionlessFunc({
  description: 'Search business contacts by job title, level, department, company or place',
  input: SearchInput,
  output: SearchOutput,
  func: async ({ fsome }, data) => fsome.search('contacts', data),
})
