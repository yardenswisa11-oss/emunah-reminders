// Shared by the inquiry form and its existing submission endpoint.
export function isValidInquiryPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > 30 || !/^\+?[\d\s()-]+$/.test(trimmed)) return false;
  const compact = trimmed.replace(/[\s()-]/g, "");
  const local = compact.replace(/^(?:\+972|00972)/, "0");
  return /^(?:05\d{8}|0[23489]\d{7}|07\d{8})$/.test(local);
}