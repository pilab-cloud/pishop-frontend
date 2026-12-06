export function defaultFormatMoney(amount: number, currency = 'HUF', locale = 'hu-HU'): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}
