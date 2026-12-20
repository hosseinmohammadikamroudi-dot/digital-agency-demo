const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'

/** Converts Persian and Arabic-Indic digits to Latin digits. */
export function toLatinDigits(value: string): string {
  let result = ''
  for (const char of value) {
    const persianIndex = PERSIAN_DIGITS.indexOf(char)
    if (persianIndex >= 0) {
      result += String(persianIndex)
      continue
    }
    const arabicIndex = ARABIC_DIGITS.indexOf(char)
    if (arabicIndex >= 0) {
      result += String(arabicIndex)
      continue
    }
    result += char
  }
  return result
}

/**
 * Normalizes Iranian mobile numbers to the canonical `09xxxxxxxxx` format.
 * Accepts Persian/Arabic digits, spaces, dashes, `+98`, `0098` and `98` prefixes.
 */
export function normalizeIranianMobile(input: string): string | null {
  let value = toLatinDigits(input).replace(/[\s\-()]/g, '')
  if (value.startsWith('+98')) value = `0${value.slice(3)}`
  else if (value.startsWith('0098')) value = `0${value.slice(4)}`
  else if (value.startsWith('98') && value.length === 12) value = `0${value.slice(2)}`
  else if (value.startsWith('9') && value.length === 10) value = `0${value}`

  if (!/^09\d{9}$/.test(value)) return null
  return value
}
