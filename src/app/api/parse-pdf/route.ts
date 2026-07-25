import { NextRequest, NextResponse } from 'next/server'
// Import the inner implementation directly — pdf-parse's index.js runs a debug branch
// at import time when bundled (module.parent is undefined), which crashes trying to
// read a test fixture that doesn't exist in the Next.js build.
const pdfParse = require('pdf-parse/lib/pdf-parse.js')
import { parsePdfInvoiceText } from '@/lib/pdf/parsePdfInvoiceText'

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const file = formData.get('file')

  // Next 13's polyfilled FormData can hand back a File whose Blob prototype isn't the
  // same class reference as the global Blob, so `instanceof Blob` unreliably returns
  // false here — duck-type on arrayBuffer() instead.
  if (!file || typeof (file as { arrayBuffer?: unknown }).arrayBuffer !== 'function') {
    return NextResponse.json({ error: 'Ficheiro em falta.' }, { status: 400 })
  }

  const buffer = Buffer.from(await (file as Blob).arrayBuffer())

  let text: string
  try {
    const parsed = await pdfParse(buffer)
    text = parsed.text
  } catch (err) {
    console.error('pdf-parse failed:', err)
    return NextResponse.json({ error: 'Não foi possível ler o ficheiro PDF.' }, { status: 400 })
  }

  const result = parsePdfInvoiceText(text)
  return NextResponse.json(result)
}
