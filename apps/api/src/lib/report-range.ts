export function parseReportRange(
  fromInput?: string,
  toInput?: string,
): { from: Date | null; toExclusive: Date | null } {
  const from = fromInput ? new Date(`${fromInput}T00:00:00.000Z`) : null
  let toExclusive: Date | null = null
  if (toInput) {
    const start = new Date(`${toInput}T00:00:00.000Z`)
    if (!Number.isNaN(start.getTime())) {
      toExclusive = new Date(start.getTime() + 24 * 60 * 60 * 1000)
    }
  }
  return {
    from: from && !Number.isNaN(from.getTime()) ? from : null,
    toExclusive,
  }
}

export function toRangeDto(from?: string, to?: string): { from: string | null; to: string | null } {
  return { from: from ?? null, to: to ?? null }
}
