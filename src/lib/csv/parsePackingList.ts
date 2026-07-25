import Papa from 'papaparse'
import type { PackingListField, PackingListRow, ParsePackingListResult } from './types'

/**
 * Header aliases are kept separate from the parsing/mapping logic below so this
 * is the only spot to touch once real supplier file formats are known.
 */
const FIELD_ALIASES: Record<PackingListField, string[]> = {
  reference: ['referencia', 'ref', 'sku', 'codigo', 'cod'],
  description: ['descricao', 'designacao', 'artigo', 'produto', 'nome'],
  quantity: ['quantidade', 'qtd', 'qty', 'quant', 'unidades'],
  price: ['preco', 'precounitario', 'valor', 'price', 'pvp'],
}

function normalizeHeader(header: string): string {
  return header
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function mapColumns(headers: string[]): Partial<Record<PackingListField, string>> {
  const normalized = headers.map((h) => ({ original: h, normalized: normalizeHeader(h) }))
  const map: Partial<Record<PackingListField, string>> = {}

  for (const field of Object.keys(FIELD_ALIASES) as PackingListField[]) {
    const aliases = FIELD_ALIASES[field]
    const exact = normalized.find((h) => aliases.includes(h.normalized))
    const partial = normalized.find((h) => aliases.some((alias) => h.normalized.includes(alias)))
    const match = exact ?? partial
    if (match) map[field] = match.original
  }

  return map
}

function parseNumber(raw: string | undefined): number | null {
  if (raw === undefined) return null
  let value = raw.trim()
  if (!value) return null

  value = value.replace(/[^\d,.-]/g, '')
  const hasComma = value.includes(',')
  const hasDot = value.includes('.')

  if (hasComma && hasDot) {
    value = value.replace(/\./g, '').replace(',', '.')
  } else if (hasComma) {
    value = value.replace(',', '.')
  }

  const parsed = Number.parseFloat(value)
  return Number.isNaN(parsed) ? null : parsed
}

const FIELD_LABELS_PT: Record<PackingListField, string> = {
  reference: 'Referência',
  description: 'Descrição',
  quantity: 'Quantidade',
  price: 'Preço',
}

export function parsePackingList(file: File): Promise<ParsePackingListResult> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields ?? []
        const columnMap = mapColumns(headers)
        const warnings: string[] = []

        for (const field of Object.keys(FIELD_ALIASES) as PackingListField[]) {
          if (!columnMap[field]) {
            warnings.push(`Não foi possível identificar a coluna "${FIELD_LABELS_PT[field]}".`)
          }
        }

        let unparsableNumbers = 0
        const rows: PackingListRow[] = results.data.map((rawRow) => {
          const quantityRaw = columnMap.quantity ? rawRow[columnMap.quantity] : undefined
          const priceRaw = columnMap.price ? rawRow[columnMap.price] : undefined
          const quantity = parseNumber(quantityRaw)
          const price = parseNumber(priceRaw)

          const quantityInvalid = quantityRaw?.trim() && quantity === null
          const priceInvalid = priceRaw?.trim() && price === null
          if (quantityInvalid || priceInvalid) unparsableNumbers += 1

          return {
            reference: columnMap.reference ? (rawRow[columnMap.reference] ?? '').trim() : '',
            description: columnMap.description ? (rawRow[columnMap.description] ?? '').trim() : '',
            quantity,
            price,
          }
        })

        if (unparsableNumbers > 0) {
          warnings.push(`${unparsableNumbers} linha(s) com valores numéricos não reconhecidos.`)
        }

        resolve({ rows, headers, columnMap, warnings })
      },
      error: (error) => reject(error),
    })
  })
}
