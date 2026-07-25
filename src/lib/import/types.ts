/** Common row shape both the CSV and PDF parsers produce, for downstream matching/display. */
export interface ImportedRow {
  reference: string
  description: string
  quantity: number | null
  price: number | null
  totalPrice?: number | null
}
