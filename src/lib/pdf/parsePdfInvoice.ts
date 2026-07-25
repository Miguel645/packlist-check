import type { ParsePdfInvoiceResult } from './types'

/** Sends the PDF to the server (pdf-parse needs Node, not the browser) and parses the response. */
export async function parsePdfInvoice(file: File): Promise<ParsePdfInvoiceResult> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch('/api/parse-pdf', { method: 'POST', body: formData })
  if (!response.ok) {
    throw new Error('Não foi possível processar o PDF.')
  }
  return response.json()
}
