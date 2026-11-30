/** "rahul@example.com" → "r***@example.com" */
export function maskEmail(email: string): string {
  return email.replace(/(^.).*(@.*$)/, "$1***$2");
}

/** "9876543210" → "98******10" */
export function maskPhone(phone: string): string {
  const digits = phone.trim();
  if (digits.length <= 4) return "****";
  return `${digits.slice(0, 2)}${"*".repeat(Math.max(2, digits.length - 4))}${digits.slice(-2)}`;
}
