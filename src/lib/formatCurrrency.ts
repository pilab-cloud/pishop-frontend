export function formatCurrency(
  amount: number,
  currencyCode = "HUF",
  locale = "hu-HU",
) {
  try {
    const digits =
      new Intl.NumberFormat("en", {
        style: "currency",
        currency: currencyCode,
      }).resolvedOptions().maximumFractionDigits ?? 2;

    const formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

    return formatter.format(amount);
  } catch (error) {
    console.error("Error formatting currency:", error);
    return `${currencyCode} ${amount.toFixed(2)}`; // Fallback format
  }
}
