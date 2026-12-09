export function monthRange(months: string[]): string[] {
  return [...new Set(months)].sort()
}
