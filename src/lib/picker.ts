import { LanguageData, LabelKey, generateLocalAddress, formatAddress } from "./datasets";
import { formatIndianDate, formatPhone, formatRupees, makeUpiId } from "./format";
import { looksLikeFullName } from "./names";

// Deterministic seeded RNG so the same seed gives the same content.
// Designers can re-run a test and get identical results.
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

export type TextKind =
  | "label" | "name" | "city" | "phone" | "pin" | "money"
  | "upi" | "date" | "sentence" | "short" | "number";

const ENGLISH_LABELS: Record<string, LabelKey> = {
  "continue": "continue", "pay now": "payNow", "pay": "payNow",
  "delivery address": "deliveryAddress", "address": "deliveryAddress",
  "order placed": "orderPlaced", "add to cart": "addToCart",
  "search": "search", "home": "home", "profile": "profile",
  "offers": "offers", "offer": "offers", "free delivery": "freeDelivery",
  "total": "total", "see all": "seeAll", "view all": "seeAll",
  "welcome": "welcome", "checkout": "checkout", "check out": "checkout",
};

export function classifyText(raw: string, layerName?: string): { kind: TextKind; labelKey?: LabelKey } {
  const text = raw.trim();
  const lower = text.toLowerCase();
  if (ENGLISH_LABELS[lower]) return { kind: "label", labelKey: ENGLISH_LABELS[lower] };
  if (/@(okhdfcbank|okicici|okaxis|oksbi|paytm|ybl|upi)\b/.test(lower)) return { kind: "upi" };
  if (/^\+?91[\s-]?[6-9]\d{4}[\s-]?\d{5}$/.test(text.replace(/\s/g, " ").trim()) ||
      /^[6-9]\d{9}$/.test(text.replace(/[\s-]/g, ""))) return { kind: "phone" };
  if (/^[1-9]\d{5}$/.test(text)) return { kind: "pin" };
  if (/[₹$]/.test(text) || /\b(rs\.?|inr)\b/i.test(text)) return { kind: "money" };
  if (/\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/.test(text) ||
      /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(text)) return { kind: "date" };
  if (/^[\d,]+(\.\d+)?$/.test(text)) return { kind: "number" };
  if (looksLikeFullName(text, layerName)) return { kind: "name" };
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 1 && text.length <= 16) return { kind: "short" };
  if (words.length <= 3 && text.length <= 28) return { kind: "city" };
  return { kind: "sentence" };
}

export type Mode = "realistic" | "stress";

export function replacementFor(
  original: string,
  lang: LanguageData,
  rng: () => number,
  mode: Mode,
  layerName?: string
): string {
  const { kind, labelKey } = classifyText(original, layerName);
  const city = pick(rng, lang.cities);
  switch (kind) {
    case "label":
      return lang.labels[labelKey as LabelKey];
    case "name":
      return pick(rng, lang.names);
    case "city": {
      const addr = generateLocalAddress(lang, rng);
      return mode === "stress"
        ? formatAddress(addr, true, true)
        : addr.city + ", " + addr.state;
    }
    case "phone": {
      const first = String(6 + Math.floor(rng() * 4));
      let rest = "";
      for (let i = 0; i < 9; i++) rest += String(Math.floor(rng() * 10));
      return formatPhone(first + rest);
    }
    case "pin":
      return city.pin;
    case "money": {
      const amounts = mode === "stress"
        ? [129999, 1049999, 24950, 100000]
        : [499, 1299, 2499, 9999, 49999];
      return formatRupees(pick(rng, amounts));
    }
    case "upi":
      return makeUpiId(pick(rng, lang.latinNames), Math.floor(rng() * 900) + 100, Math.floor(rng() * 7));
    case "date":
      return formatIndianDate(1 + Math.floor(rng() * 28), 1 + Math.floor(rng() * 12), 2026);
    case "number":
      return String(100 + Math.floor(rng() * 900));
    case "short":
      return pick(rng, [lang.labels.offers, lang.labels.home, lang.labels.search, lang.labels.total]);
    case "sentence":
    default:
      return mode === "stress" ? pick(rng, lang.longStrings) : pick(rng, lang.sentences);
  }
}

export interface PlannedNode {
  id: string;
  name: string;
  original: string;
  replacement: string;
  kind: TextKind;
}

export function planReplacements(
  nodes: { id: string; name: string; characters: string }[],
  lang: LanguageData,
  seed: number,
  mode: Mode
): PlannedNode[] {
  const rng = mulberry32(seed);
  return nodes
    .filter((n) => n.characters.trim().length > 0)
    .map((n) => ({
      id: n.id,
      name: n.name,
      original: n.characters,
      replacement: replacementFor(n.characters, lang, rng, mode, n.name),
      kind: classifyText(n.characters, n.name).kind,
    }));
}
