import { supabase } from '@/lib/supabase/client'
import type { ReferenceMapping } from './types'

const TABLE = 'reference_mappings'

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Configuração do Supabase em falta. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    )
  }
  return supabase
}

/** Looks up known mappings for a supplier's reference codes. Keyed by supplier_reference. */
export async function lookupMappings(
  supplierName: string,
  supplierReferences: string[]
): Promise<Map<string, ReferenceMapping>> {
  const uniqueReferences = Array.from(new Set(supplierReferences.filter(Boolean)))
  const map = new Map<string, ReferenceMapping>()
  if (uniqueReferences.length === 0) return map

  const client = requireSupabase()
  const { data, error } = await client
    .from(TABLE)
    .select('internal_reference, supplier_reference, product_name')
    .eq('supplier_name', supplierName)
    .in('supplier_reference', uniqueReferences)

  if (error) throw error

  for (const row of data ?? []) {
    map.set(row.supplier_reference, {
      internalReference: row.internal_reference,
      supplierName,
      supplierReference: row.supplier_reference,
      productName: row.product_name,
    })
  }

  return map
}

/** Persists a supplier reference → internal reference mapping (upserts on supplier_name + supplier_reference). */
export async function saveMapping(mapping: ReferenceMapping): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from(TABLE).upsert(
    {
      internal_reference: mapping.internalReference,
      supplier_name: mapping.supplierName,
      supplier_reference: mapping.supplierReference,
      product_name: mapping.productName,
    },
    { onConflict: 'supplier_name,supplier_reference' }
  )

  if (error) throw error
}
