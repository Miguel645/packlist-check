export interface ParsedPdfItem {
  reference: string
  description: string
  quantity: number | null
  /** Net (unit) price — kept consistent with PackingListRow.price from the CSV parser. */
  price: number | null
  /** Total EUR for the line (price × quantity, as printed on the invoice). */
  totalPrice: number | null
}

export interface ParsePdfInvoiceResult {
  rows: ParsedPdfItem[]
  warnings: string[]
}
