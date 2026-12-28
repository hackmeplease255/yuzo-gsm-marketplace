/** Recognises a 15-digit IMEI (Luhn checksum) or an 8-14 character serial number. */
export function identifyDevice(input: string): { kind: "imei" | "serial"; value: string } | null {
  const value = input.replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{15}$/.test(value)) {
    let sum = 0;
    for (let i = 0; i < 15; i++) {
      let digit = Number(value[i]);
      if (i % 2 === 1) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
    }
    return sum % 10 === 0 ? { kind: "imei", value } : null;
  }
  if (/^[A-Z0-9]{8,14}$/.test(value) && /[A-Z]/.test(value)) return { kind: "serial", value };
  return null;
}
