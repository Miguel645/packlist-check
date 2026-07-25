export function formatNumber(value: number | null): string {
  return value === null ? '—' : value.toLocaleString('pt-PT')
}

export function formatPrice(value: number | null): string {
  return value === null ? '—' : value.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })
}
