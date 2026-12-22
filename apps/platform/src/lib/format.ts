// Screen specs 1: phone shown as +91 98765 43210; times shown in Asia/Kolkata. No server-only imports here.
export function formatPhone(e164: string | null): string {
  if (!e164) return '-';
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** CLAUDE.md: money is integer paise, shown with Indian digit grouping (₹1,49,900). */
export function formatInr(paise: bigint): string {
  const negative = paise < 0n;
  const abs = negative ? -paise : paise;
  const rupees = abs / 100n;
  const cents = abs % 100n;
  const grouped = Number(rupees).toLocaleString('en-IN');
  const tail = cents === 0n ? '' : `.${cents.toString().padStart(2, '0')}`;
  return `${negative ? '-' : ''}₹${grouped}${tail}`;
}

/** Form text for an amount: 149900n -> "1499", 149950n -> "1499.50". */
export function paiseToRupeesText(paise: bigint): string {
  const rupees = paise / 100n;
  const cents = paise % 100n;
  return cents === 0n ? rupees.toString() : `${rupees}.${cents.toString().padStart(2, '0')}`;
}
