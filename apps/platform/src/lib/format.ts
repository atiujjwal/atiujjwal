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
