import type { ParsePdfInvoiceResult, ParsedPdfItem } from './types'

/**
 * Parses the raw text of a GIII/DKNY-style invoice PDF (as extracted by pdf-parse) into item rows.
 *
 * pdf-parse flattens the table into plain lines with no column information, so this relies on
 * fixed patterns observed in real invoices from this supplier:
 *   - each item starts on a line like "DW2100283 /DP6P3993 /" (style code / old material code /)
 *   - followed by a country-of-origin line, a repeated "Customer PO: ..." block, the description,
 *     a composition line ("60% COTTON, 40% POLYESTER"), commodity code, etc.
 *   - the row ends with a run-on numbers line like "328.75 28.7586.25" (qty + gross + net + total,
 *     with no separator between net and total because the PDF columns render back-to-back)
 *
 * If a future invoice from this supplier doesn't match, this is the file to adapt.
 */

const TABLE_START_MARKER = 'Style / Old Mat. / Cust. Material'
const TABLE_END_MARKER = 'Intra-community supply'

const ITEM_START_REGEX = /^(\S+)\s*\/(\S+)\s*\/\s*$/
const NUMBERS_LINE_REGEX = /^(\d+?)(\d+\.\d{2})\s(\d+\.\d{2})(\d+\.\d{2})$/
const COMPOSITION_LINE_REGEX = /^\d+%/

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function stripCustomerPO(text: string, customerPO: string | null): string {
  if (!customerPO) return text
  const pattern = new RegExp('Customer PO:\\s*' + escapeRegExp(customerPO).replace(/\s+/g, '\\s+'))
  return normalizeWhitespace(text.replace(pattern, ''))
}

export function parsePdfInvoiceText(rawText: string): ParsePdfInvoiceResult {
  const allLines = rawText.split('\n').map((line) => line.replace(/\r$/, ''))
  const warnings: string[] = []

  const startIdx = allLines.findIndex((line) => line.includes(TABLE_START_MARKER))
  const searchFrom = startIdx === -1 ? 0 : startIdx
  if (startIdx === -1) {
    warnings.push('Não foi possível localizar o início da tabela de artigos.')
  }

  const endIdxRelative = allLines.slice(searchFrom).findIndex((line) => line.includes(TABLE_END_MARKER))
  const endIdx = endIdxRelative === -1 ? allLines.length : searchFrom + endIdxRelative

  const tableLines = allLines.slice(searchFrom, endIdx)

  const itemStarts = tableLines
    .map((line, index) => ({ index, match: line.match(ITEM_START_REGEX) }))
    .filter((entry): entry is { index: number; match: RegExpMatchArray } => entry.match !== null)

  if (itemStarts.length === 0) {
    warnings.push('Não foram encontrados artigos na fatura.')
    return { rows: [], warnings }
  }

  const headerText = tableLines.slice(0, itemStarts[0].index).join(' ')
  const poMatch = headerText.match(/Customer PO:\s*(.+)$/)
  const customerPO = poMatch ? normalizeWhitespace(poMatch[1]) : null

  const rows: ParsedPdfItem[] = itemStarts.map(({ index: blockStart, match }, i) => {
    const blockEnd = i + 1 < itemStarts.length ? itemStarts[i + 1].index : tableLines.length
    const block = tableLines.slice(blockStart, blockEnd)
    const reference = match[1]

    const numbersIdx = block.findIndex((line) => NUMBERS_LINE_REGEX.test(line))
    if (numbersIdx === -1) {
      warnings.push(`Não foi possível encontrar quantidade/preço para a referência "${reference}".`)
    }

    const compositionIdx = block.findIndex(
      (line, idx) => idx >= 2 && (numbersIdx === -1 || idx < numbersIdx) && COMPOSITION_LINE_REGEX.test(line)
    )
    const descriptionEndIdx = compositionIdx !== -1 ? compositionIdx : numbersIdx !== -1 ? numbersIdx : block.length

    const descriptionRaw = normalizeWhitespace(block.slice(2, descriptionEndIdx).join(' '))
    const description = stripCustomerPO(descriptionRaw, customerPO)

    const numbers = numbersIdx !== -1 ? block[numbersIdx].match(NUMBERS_LINE_REGEX) : null

    return {
      reference,
      description,
      quantity: numbers ? Number.parseInt(numbers[1], 10) : null,
      price: numbers ? Number.parseFloat(numbers[3]) : null,
      totalPrice: numbers ? Number.parseFloat(numbers[4]) : null,
    }
  })

  return { rows, warnings }
}
