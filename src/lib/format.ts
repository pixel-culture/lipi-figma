// Indian number formatting: lakh and crore grouping.
// 100000 -> 1,00,000 ; 12345678 -> 1,23,45,678
export function formatIndianNumber(value: number): string {
  const negative = value < 0;
  const abs = Math.abs(value);
  const parts = String(abs).split(".");
  let intPart = parts[0];
  const decPart = parts.length > 1 ? "." + parts[1] : "";
  if (intPart.length > 3) {
    const lastThree = intPart.slice(-3);
    let rest = intPart.slice(0, -3);
    const groups: string[] = [];
    while (rest.length > 2) {
      groups.unshift(rest.slice(-2));
      rest = rest.slice(0, -2);
    }
    if (rest.length > 0) groups.unshift(rest);
    intPart = groups.join(",") + "," + lastThree;
  }
  return (negative ? "-" : "") + intPart + decPart;
}

export function formatRupees(amount: number): string {
  return "₹" + formatIndianNumber(amount);
}

export function isValidPin(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin);
}

export function formatPhone(digits10: string): string {
  const d = digits10.replace(/\D/g, "").slice(-10);
  return "+91 " + d.slice(0, 5) + " " + d.slice(5);
}

const UPI_HANDLES = ["okhdfcbank", "okicici", "okaxis", "oksbi", "paytm", "ybl", "upi"];

export function makeUpiId(nameLatin: string, suffix: number, handleIndex: number): string {
  const base = nameLatin.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12) || "user";
  const handle = UPI_HANDLES[Math.abs(handleIndex) % UPI_HANDLES.length];
  return base + String(suffix % 1000) + "@" + handle;
}

export function formatIndianDate(day: number, month: number, year: number): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const m = months[((month - 1) % 12 + 12) % 12];
  return String(day) + " " + m + " " + String(year);
}
