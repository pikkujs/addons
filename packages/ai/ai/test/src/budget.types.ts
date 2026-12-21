import type { FlattenedRPCMap } from '../.pikku/rpc/pikku-rpc-wirings-map.internal.gen.d.js'
import type { BudgetStatus } from '@pikku/addon-ai'

type Assert<T extends true> = T
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
type Operation = FlattenedRPCMap['ai:getBudgetStatus']

export type InputIsModelOnly = Assert<Equal<keyof Operation['input'], 'model'>>
export type InputIsRequired = Assert<
  Equal<Operation['input'], { model: string }>
>
export type OutputMatchesReader = Assert<
  Equal<Operation['output'], BudgetStatus>
>
export type NoSettlementRPC = Assert<
  Equal<
    Extract<keyof FlattenedRPCMap, 'ai:admit' | 'ai:commit' | 'ai:bootstrap'>,
    never
  >
>
