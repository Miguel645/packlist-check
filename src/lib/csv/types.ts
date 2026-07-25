export type PackingListField = 'reference' | 'description' | 'quantity' | 'price'

export interface PackingListRow {
  reference: string
  description: string
  quantity: number | null
  price: number | null
}

export interface ParsePackingListResult {
  rows: PackingListRow[]
  /** Original header names, in file order, as detected by PapaParse. */
  headers: string[]
  /** Which detected header was mapped to each known field, if any. */
  columnMap: Partial<Record<PackingListField, string>>
  /** Human-readable warnings (missing columns, unparsable values, etc). */
  warnings: string[]
}
