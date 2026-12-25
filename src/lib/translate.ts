import { LanguageCode, LanguageData, generateLocalAddress, formatAddress } from "./datasets";
import { formatIndianNumber, formatPhone, formatRupees, makeUpiId } from "./format";
import {
  isLikelyAvatarInitials,
  looksLikeFirstName,
  looksLikeFullName,
} from "./names";
import { lookupPhrase, normalizePhrase } from "./phrasebook";
import { mulberry32, pick } from "./picker";

export type LocalLibrary = Record<string, Partial<Record<LanguageCode, string>>>;

// Translation engine, honest about what it is:
// 1. Phrasebook lookup for common app strings (natural app phrasing).
// 2. Pattern translation for dynamic strings (prices, percents, counts,
//    delivery times, OTP messages, greetings with names).
// 3. Locale content swap for names, addresses, phones, UPI ids, PINs.
// 4. Anything else is kept as is and reported as needing review.
//    We never silently mangle a string we do not understand.
// Fully offline. No network, no API key in v1.

export type TranslateStatus = "translated" | "pattern" | "locale" | "kept" | "review";

export type LayerTypeOverride =
  | "auto"
  | "name"
  | "first-name"
  | "initials"
  | "address"
  | "city"
  | "area"
  | "pin"
  | "phone"
  | "upi"
  | "money"
  | "date"
  | "sentence"
  | "keep";

export const LAYER_TYPE_OPTIONS: { value: LayerTypeOverride; label: string }[] = [
  { value: "auto", label: "Auto detect" },
  { value: "name", label: "Name (full)" },
  { value: "first-name", label: "First name" },
  { value: "initials", label: "Initials" },
  { value: "address", label: "Address (full)" },
  { value: "city", label: "City & State" },
  { value: "area", label: "Locality / Area" },
  { value: "pin", label: "PIN code" },
  { value: "phone", label: "Phone number" },
  { value: "upi", label: "UPI ID" },
  { value: "money", label: "Price / Money" },
  { value: "date", label: "Date" },
  { value: "sentence", label: "UI / Sentence" },
  { value: "keep", label: "Keep as is" },
];

export interface TranslateResult {
  original: string;
  text: string;
  status: TranslateStatus;
  confidence: number;
  kind: string;
}

const MONTHS: Record<LanguageCode, string[]> = {
  ml: ["ജനു", "ഫെബ്രു", "മാർച്ച്", "ഏപ്രി", "മേയ്", "ജൂൺ", "ജൂലൈ", "ഓഗ", "സെപ്", "ഒക്ടോ", "നവം", "ഡിസം"],
  hi: ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुल", "अग", "सित", "अक्टू", "नव", "दिस"],
  ta: ["ஜன", "பிப்", "மார்", "ஏப்", "மே", "ஜூன்", "ஜூலை", "ஆக", "செப்", "அக்", "நவ", "டிச"],
  te: ["జన", "ఫిబ్ర", "మార్చి", "ఏప్రి", "మే", "జూన్", "జూలై", "ఆగ", "సెప్టె", "అక్టో", "నవం", "డిసెం"],
  kn: ["ಜನ", "ಫೆಬ್ರು", "ಮಾರ್ಚ್", "ಏಪ್ರಿ", "ಮೇ", "ಜೂನ್", "ಜುಲೈ", "ಆಗ", "ಸೆಪ್ಟೆಂ", "ಅಕ್ಟೋ", "ನವಂ", "ಡಿಸೆಂ"],
  bn: ["জানু", "ফেব্রু", "মার্চ", "এপ্রি", "মে", "জুন", "জুলাই", "আগ", "সেপ্টে", "অক্টো", "নভে", "ডিসে"],
  mr: ["जाने", "फेब्रु", "मार्च", "एप्रि", "मे", "जून", "जुलै", "ऑग", "सप्टें", "ऑक्टो", "नोव्हें", "डिसें"],
};

const WORDS: Record<LanguageCode, Record<string, string>> = {
  ml: { items: "സാധനങ്ങൾ", item: "സാധനം", off: "കിഴിവ്", mins: "മിനിറ്റ്", min: "മിനിറ്റ്", kmAway: "കി.മീ അകലെ", save: "ലാഭിക്കുക", onlyLeft: "മാത്രം ബാക്കി", freeAbove: "മുകളിൽ സൗജന്യ ഡെലിവറി", deliveryIn: "ഡെലിവറി", arrivingBy: "എത്തുന്നത്", qty: "എണ്ണം", total: "ആകെ", hi: "ഹായ്", hello: "ഹലോ", welcomeBack: "വീണ്ടും സ്വാഗതം", otpIs: "നിങ്ങളുടെ OTP", doNotShare: "ആരുമായും പങ്കിടരുത്", am: "രാവിലെ", pm: "വൈകുന്നേരം", today: "ഇന്ന്", tomorrow: "നാളെ", orderId: "ഓർഡർ ഐഡി", upTo: "വരെ", ratings: "റേറ്റിംഗുകൾ", minutesAgo: "മിനിറ്റ് മുമ്പ്", hoursAgo: "മണിക്കൂർ മുമ്പ്", daysAgo: "ദിവസം മുമ്പ്", daysLeft: "ദിവസം ബാക്കി", startingAt: "മുതൽ", cashback: "ക്യാഷ്ബാക്ക്", flat: "ഫ്ലാറ്റ്", buyWord: "വാങ്ങൂ", freeWord: "സൗജന്യം", ratingWord: "റേറ്റിംഗ്", opensAt: "തുറക്കുന്നത്", closesAt: "അടയ്ക്കുന്നത്", perMonth: "മാസം", perYear: "വർഷം", deliveredOn: "ഡെലിവറി ചെയ്തത്", orderedOn: "ഓർഡർ ചെയ്തത്", arrivesIn: "എത്തും", eta: "എത്തുന്ന സമയം", completeWord: "പൂർത്തിയായി", stepWord: "ഘട്ടം", pageWord: "പേജ്", ofWord: "ൽ", hrShort: "മ", minShort: "മി", readWord: "വായന", leftWord: "ബാക്കി" },
  hi: { items: "आइटम", item: "आइटम", off: "छूट", mins: "मिनट", min: "मिनट", kmAway: "कि.मी. दूर", save: "बचाएं", onlyLeft: "ही बचे हैं", freeAbove: "से ऊपर मुफ़्त डिलीवरी", deliveryIn: "डिलीवरी", arrivingBy: "पहुंचेगा", qty: "मात्रा", total: "कुल", hi: "नमस्ते", hello: "नमस्ते", welcomeBack: "वापस स्वागत है", otpIs: "आपका OTP है", doNotShare: "किसी के साथ साझा न करें", am: "सुबह", pm: "शाम", today: "आज", tomorrow: "कल", orderId: "ऑर्डर आईडी", upTo: "तक", ratings: "रेटिंग", minutesAgo: "मिनट पहले", hoursAgo: "घंटे पहले", daysAgo: "दिन पहले", daysLeft: "दिन बचे हैं", startingAt: "से शुरू", cashback: "कैशबैक", flat: "फ्लैट", buyWord: "खरीदें", freeWord: "मुफ़्त पाएं", ratingWord: "रेटिंग", opensAt: "खुलता है", closesAt: "बंद होता है", perMonth: "महीना", perYear: "साल", deliveredOn: "डिलीवरी हुई", orderedOn: "ऑर्डर किया", arrivesIn: "में पहुंचेगा", eta: "पहुंचने का समय", completeWord: "पूरा हुआ", stepWord: "चरण", pageWord: "पेज", ofWord: "में से", hrShort: "घं", minShort: "मि", readWord: "पढ़ने का समय", leftWord: "बचे" },
  ta: { items: "பொருட்கள்", item: "பொருள்", off: "தள்ளுபடி", mins: "நிமிடங்கள்", min: "நிமிடம்", kmAway: "கி.மீ தொலைவில்", save: "சேமிக்கவும்", onlyLeft: "மட்டுமே மீதம்", freeAbove: "மேல் இலவச டெலிவரி", deliveryIn: "டெலிவரி", arrivingBy: "வந்து சேரும்", qty: "அளவு", total: "மொத்தம்", hi: "வணக்கம்", hello: "வணக்கம்", welcomeBack: "மீண்டும் வரவேற்கிறோம்", otpIs: "உங்கள் OTP", doNotShare: "யாருடனும் பகிர வேண்டாம்", am: "காலை", pm: "மாலை", today: "இன்று", tomorrow: "நாளை", orderId: "ஆர்டர் ஐடி", upTo: "வரை", ratings: "மதிப்பீடுகள்", minutesAgo: "நிமிடங்களுக்கு முன்", hoursAgo: "மணி நேரத்திற்கு முன்", daysAgo: "நாட்களுக்கு முன்", daysLeft: "நாட்கள் மீதம்", startingAt: "முதல்", cashback: "கேஷ்பேக்", flat: "நேரடி", buyWord: "வாங்கினால்", freeWord: "இலவசம்", ratingWord: "மதிப்பீடு", opensAt: "திறக்கும் நேரம்", closesAt: "மூடும் நேரம்", perMonth: "மாதம்", perYear: "ஆண்டு", deliveredOn: "வழங்கப்பட்டது", orderedOn: "ஆர்டர் செய்தது", arrivesIn: "இல் வரும்", eta: "எதிர்பார்க்கப்படும் நேரம்", completeWord: "முடிந்தது", stepWord: "படி", pageWord: "பக்கம்", ofWord: "/", hrShort: "ம", minShort: "நி", readWord: "வாசிப்பு", leftWord: "மீதம்" },
  te: { items: "వస్తువులు", item: "వస్తువు", off: "తగ్గింపు", mins: "నిమిషాలు", min: "నిమిషం", kmAway: "కి.మీ దూరంలో", save: "ఆదా చేయండి", onlyLeft: "మాత్రమే మిగిలాయి", freeAbove: "పైన ఉచిత డెలివరీ", deliveryIn: "డెలివరీ", arrivingBy: "చేరుతుంది", qty: "పరిమాణం", total: "మొత్తం", hi: "నమస్కారం", hello: "నమస్కారం", welcomeBack: "మళ్లీ స్వాగతం", otpIs: "మీ OTP", doNotShare: "ఎవరితోనూ పంచుకోవద్దు", am: "ఉదయం", pm: "సాయంత్రం", today: "ఈరోజు", tomorrow: "రేపు", orderId: "ఆర్డర్ ఐడీ", upTo: "వరకు", ratings: "రేటింగులు", minutesAgo: "నిమిషాల క్రితం", hoursAgo: "గంటల క్రితం", daysAgo: "రోజుల క్రితం", daysLeft: "రోజులు మిగిలాయి", startingAt: "నుంచి ప్రారంభం", cashback: "క్యాష్‌బ్యాక్", flat: "ఫ్లాట్", buyWord: "కొంటే", freeWord: "ఉచితం", ratingWord: "రేటింగ్", opensAt: "తెరిచే సమయం", closesAt: "మూసే సమయం", perMonth: "నెల", perYear: "సంవత్సరం", deliveredOn: "డెలివరీ అయింది", orderedOn: "ఆర్డర్ చేసిన తేదీ", arrivesIn: "లో చేరుతుంది", eta: "అంచనా సమయం", completeWord: "పూర్తయింది", stepWord: "దశ", pageWord: "పేజీ", ofWord: "/", hrShort: "గం", minShort: "ని", readWord: "చదవడానికి", leftWord: "మిగిలాయి" },
  kn: { items: "ವಸ್ತುಗಳು", item: "ವಸ್ತು", off: "ರಿಯಾಯಿತಿ", mins: "ನಿಮಿಷಗಳು", min: "ನಿಮಿಷ", kmAway: "ಕಿ.ಮೀ ದೂರದಲ್ಲಿ", save: "ಉಳಿಸಿ", onlyLeft: "ಮಾತ್ರ ಉಳಿದಿವೆ", freeAbove: "ಮೇಲೆ ಉಚಿತ ವಿತರಣೆ", deliveryIn: "ವಿತರಣೆ", arrivingBy: "ತಲುಪುತ್ತದೆ", qty: "ಪ್ರಮಾಣ", total: "ಒಟ್ಟು", hi: "ನಮಸ್ಕಾರ", hello: "ನಮಸ್ಕಾರ", welcomeBack: "ಮತ್ತೆ ಸ್ವಾಗತ", otpIs: "ನಿಮ್ಮ OTP", doNotShare: "ಯಾರೊಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ", am: "ಬೆಳಿಗ್ಗೆ", pm: "ಸಂಜೆ", today: "ಇಂದು", tomorrow: "ನಾಳೆ", orderId: "ಆರ್ಡರ್ ಐಡಿ", upTo: "ವರೆಗೆ", ratings: "ರೇಟಿಂಗ್‌ಗಳು", minutesAgo: "ನಿಮಿಷಗಳ ಹಿಂದೆ", hoursAgo: "ಗಂಟೆಗಳ ಹಿಂದೆ", daysAgo: "ದಿನಗಳ ಹಿಂದೆ", daysLeft: "ದಿನಗಳು ಉಳಿದಿವೆ", startingAt: "ಇಂದ ಪ್ರಾರಂಭ", cashback: "ಕ್ಯಾಶ್‌ಬ್ಯಾಕ್", flat: "ಫ್ಲಾಟ್", buyWord: "ಖರೀದಿಸಿ", freeWord: "ಉಚಿತ", ratingWord: "ರೇಟಿಂಗ್", opensAt: "ತೆರೆಯುವ ಸಮಯ", closesAt: "ಮುಚ್ಚುವ ಸಮಯ", perMonth: "ತಿಂಗಳು", perYear: "ವರ್ಷ", deliveredOn: "ವಿತರಿಸಲಾಗಿದೆ", orderedOn: "ಆರ್ಡರ್ ಮಾಡಿದ್ದು", arrivesIn: "ರಲ್ಲಿ ತಲುಪುತ್ತದೆ", eta: "ಅಂದಾಜು ಸಮಯ", completeWord: "ಪೂರ್ಣ", stepWord: "ಹಂತ", pageWord: "ಪುಟ", ofWord: "/", hrShort: "ಗಂ", minShort: "ನಿ", readWord: "ಓದು", leftWord: "ಬಾಕಿ" },
  bn: { items: "আইটেম", item: "আইটেম", off: "ছাড়", mins: "মিনিট", min: "মিনিট", kmAway: "কি.মি. দূরে", save: "বাঁচান", onlyLeft: "টিই বাকি", freeAbove: "এর উপরে ফ্রি ডেলিভারি", deliveryIn: "ডেলিভারি", arrivingBy: "পৌঁছবে", qty: "পরিমাণ", total: "মোট", hi: "নমস্কার", hello: "নমস্কার", welcomeBack: "আবার স্বাগতম", otpIs: "আপনার OTP", doNotShare: "কারো সঙ্গে শেয়ার করবেন না", am: "সকাল", pm: "বিকেল", today: "আজ", tomorrow: "আগামীকাল", orderId: "অর্ডার আইডি", upTo: "পর্যন্ত", ratings: "রেটিং", minutesAgo: "মিনিট আগে", hoursAgo: "ঘণ্টা আগে", daysAgo: "দিন আগে", daysLeft: "দিন বাকি", startingAt: "থেকে শুরু", cashback: "ক্যাশব্যাক", flat: "ফ্ল্যাট", buyWord: "কিনলে", freeWord: "ফ্রি", ratingWord: "রেটিং", opensAt: "খোলার সময়", closesAt: "বন্ধের সময়", perMonth: "মাস", perYear: "বছর", deliveredOn: "ডেলিভারি হয়েছে", orderedOn: "অর্ডার করা হয়েছে", arrivesIn: "এ পৌঁছবে", eta: "আনুমানিক সময়", completeWord: "সম্পন্ন", stepWord: "ধাপ", pageWord: "পৃষ্ঠা", ofWord: "/", hrShort: "ঘ", minShort: "মি", readWord: "পড়া", leftWord: "বাকি" },
  mr: { items: "वस्तू", item: "वस्तू", off: "सूट", mins: "मिनिटे", min: "मिनिट", kmAway: "कि.मी. दूर", save: "वाचवा", onlyLeft: "च शिल्लक", freeAbove: "वर मोफत डिलिव्हरी", deliveryIn: "डिलिव्हरी", arrivingBy: "पोहोचेल", qty: "प्रमाण", total: "एकूण", hi: "नमस्कार", hello: "नमस्कार", welcomeBack: "पुन्हा स्वागत आहे", otpIs: "तुमचा OTP", doNotShare: "कोणाशीही शेअर करू नका", am: "सकाळी", pm: "संध्याकाळी", today: "आज", tomorrow: "उद्या", orderId: "ऑर्डर आयडी", upTo: "पर्यंत", ratings: "रेटिंग", minutesAgo: "मिनिटांपूर्वी", hoursAgo: "तासांपूर्वी", daysAgo: "दिवसांपूर्वी", daysLeft: "दिवस शिल्लक", startingAt: "पासून सुरू", cashback: "कॅशबॅक", flat: "फ्लॅट", buyWord: "घ्या", freeWord: "मोफत", ratingWord: "रेटिंग", opensAt: "उघडण्याची वेळ", closesAt: "बंद होण्याची वेळ", perMonth: "महिना", perYear: "वर्ष", deliveredOn: "डिलिव्हरी झाली", orderedOn: "ऑर्डर केली", arrivesIn: "मध्ये पोहोचेल", eta: "अंदाजित वेळ", completeWord: "पूर्ण", stepWord: "पायरी", pageWord: "पृष्ठ", ofWord: "/", hrShort: "ता", minShort: "मि", readWord: "वाचन", leftWord: "शिल्लक" },
};

function parseAmount(s: string): number {
  return Number(s.replace(/,/g, ""));
}

const KNOWN_CITIES_EN = [
  "mumbai", "delhi", "bengaluru", "bangalore", "chennai", "kolkata", "hyderabad",
  "pune", "ahmedabad", "jaipur", "lucknow", "kochi", "trivandrum",
  "thiruvananthapuram", "kozhikode", "madurai", "coimbatore", "mysuru", "mysore",
  "mangaluru", "vijayawada", "visakhapatnam", "vizag", "nagpur", "indore",
  "howrah", "siliguri", "patna", "bhopal", "surat", "gurgaon", "gurugram", "noida",
];


const TITLES: Record<LanguageCode, Record<string, string>> = {
  ml: { dr: "ഡോ.", mr: "ശ്രീ", mrs: "ശ്രീമതി", ms: "കുമാരി", prof: "പ്രൊഫ." },
  hi: { dr: "डॉ.", mr: "श्री", mrs: "श्रीमती", ms: "सुश्री", prof: "प्रो." },
  ta: { dr: "டாக்டர்", mr: "திரு.", mrs: "திருமதி", ms: "செல்வி", prof: "பேராசிரியர்" },
  te: { dr: "డా.", mr: "శ్రీ", mrs: "శ్రీమతి", ms: "కుమారి", prof: "ప్రొఫెసర్" },
  kn: { dr: "ಡಾ.", mr: "ಶ್ರೀ", mrs: "ಶ್ರೀಮತಿ", ms: "ಕುಮಾರಿ", prof: "ಪ್ರೊ." },
  bn: { dr: "ডা.", mr: "শ্রী", mrs: "শ্রীমতী", ms: "কুমারী", prof: "অধ্যাপক" },
  mr: { dr: "डॉ.", mr: "श्री", mrs: "श्रीमती", ms: "कुमारी", prof: "प्रा." },
};

const NON_GREETING_NAMES = new Set([
  "there", "everyone", "everybody", "all", "again", "home", "back", "user",
  "guest", "friend", "friends", "folks", "team", "partner", "customer", "to", "in",
]);

function pickByLength(rng: () => number, candidates: string[], targetLength?: number): string {
  if (!targetLength || targetLength <= 0 || candidates.length <= 1) {
    return pick(rng, candidates);
  }
  const scored = candidates
    .map((text) => ({ text, diff: Math.abs(text.length - targetLength) }))
    .sort((a, b) => a.diff - b.diff);
  const maxDiff = Math.max(3, Math.round(targetLength * 0.35));
  const close = scored.filter((item) => item.diff <= maxDiff);
  const pool = close.length >= 2 ? close : scored.slice(0, Math.min(4, scored.length));
  return pick(rng, pool).text;
}

function localName(
  lang: LanguageData,
  rng: () => number,
  firstOnly: boolean,
  targetLength?: number
): string {
  const pool = firstOnly ? lang.names.map((n) => n.split(" ")[0]) : lang.names;
  return pickByLength(rng, pool, targetLength);
}

function generateMatchedAddress(
  lang: LanguageData,
  rng: () => number,
  targetLength?: number,
  hasPin?: boolean
): string {
  const candidates: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = generateLocalAddress(lang, rng);
    if (targetLength !== undefined && targetLength <= 24) {
      candidates.push(hasPin ? a.area + " " + a.pin : a.area + ", " + a.city);
    } else if (targetLength !== undefined && targetLength <= 42) {
      candidates.push(
        hasPin ? a.area + ", " + a.city + " " + a.pin : a.line + ", " + a.area
      );
    } else {
      candidates.push(formatAddress(a, true, hasPin !== false));
    }
  }
  return pickByLength(rng, candidates, targetLength);
}

const MODIFIER_WORDS = new Set([
  "recommended", "popular", "trending", "featured", "latest", "recent", "upcoming",
  "completed", "saved", "all", "my", "new", "active", "pending", "online", "offline",
  "free", "live",
]);

function composeLocalPhrase(text: string, code: LanguageCode): string | null {
  const words = text.trim().split(/\s+/);
  if (words.length !== 2) return null;
  const modKey = words[0].toLowerCase();
  if (!MODIFIER_WORDS.has(modKey)) return null;
  const modPhrase = lookupPhrase(words[0]);
  const nounPhrase = lookupPhrase(words[1]);
  if (!modPhrase || !nounPhrase) return null;
  return modPhrase.translations[code] + " " + nounPhrase.translations[code];
}

function looksLikeAddress(text: string): boolean {
  if (/₹|%|\boff\b/i.test(text)) return false;
  if (/\b(house|flat|plot|door|street|road|nagar|layout|sector|apartment|floor|near|opp\.?|landmark|avenue|lane|marg|main)\b/i.test(text) && /\d/.test(text)) return true;
  if (/[1-9]\d{5}/.test(text) && text.includes(",")) return true;
  if (/^(flat|house|plot|door|apt\.?|apartment)\b/i.test(text) && /\d/.test(text)) return true;
  return false;
}

function applyTypeOverride(
  raw: string,
  lang: LanguageData,
  rng: () => number,
  override: LayerTypeOverride
): TranslateResult | null {
  const done = (t: string, status: TranslateStatus, kind: string): TranslateResult =>
    ({ original: raw, text: t, status, confidence: 1, kind: "manual:" + kind });
  const text = raw.trim();
  switch (override) {
    case "auto":
      return null;
    case "keep":
      return done(raw, "kept", "keep");
    case "name":
      return done(localName(lang, rng, false, text.length), "locale", "name");
    case "first-name":
      return done(localName(lang, rng, true, text.length), "locale", "first-name");
    case "initials": {
      const latin = pick(rng, lang.latinNames);
      const initials = latin.split(".").map((part) => part[0].toUpperCase()).join("");
      const targetLen = /^[A-Za-z]{1,3}$/.test(text) ? text.length : 2;
      return done(initials.slice(0, Math.max(1, targetLen)), "locale", "initials");
    }
    case "address":
      return done(
        looksLikeAddress(text)
          ? generateMatchedAddress(lang, rng, text.length, /[1-9]\d{5}/.test(text))
          : formatAddress(generateLocalAddress(lang, rng), true, true),
        "locale",
        "address"
      );
    case "city": {
      const a = generateLocalAddress(lang, rng);
      return done(a.city + ", " + a.state, "locale", "city");
    }
    case "area": {
      const a = generateLocalAddress(lang, rng);
      return done(a.area, "locale", "area");
    }
    case "pin": {
      const a = generateLocalAddress(lang, rng);
      return done(a.pin, "locale", "pin");
    }
    case "phone": {
      const first = String(6 + Math.floor(rng() * 4));
      let rest = "";
      for (let i = 0; i < 9; i++) rest += String(Math.floor(rng() * 10));
      return done(formatPhone(first + rest), "locale", "phone");
    }
    case "upi":
      return done(
        makeUpiId(pick(rng, lang.latinNames), 100 + Math.floor(rng() * 900), Math.floor(rng() * 7)),
        "locale",
        "upi"
      );
    case "money": {
      const numMatch = text.match(/[\d,]+(?:\.\d+)?/);
      if (numMatch) {
        return done(formatRupees(parseAmount(numMatch[0])), "pattern", "money");
      }
      return done(formatRupees(pick(rng, [499, 1299, 2499, 4999, 12999])), "pattern", "money");
    }
    case "date": {
      const day = 1 + Math.floor(rng() * 28);
      const monthIdx = Math.floor(rng() * 12);
      return done(day + " " + MONTHS[lang.code][monthIdx] + " 2026", "pattern", "date");
    }
    case "sentence": {
      const phrase = lookupPhrase(text);
      if (phrase) return done(phrase.translations[lang.code], "translated", "sentence");
      return done(pick(rng, lang.sentences), "translated", "sentence");
    }
  }
}

function cleanTextInput(raw: string): string {
  return raw
    .replace(/\r\n|\r|\u2028|\u2029/g, "\n")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u00A0\u2007\u202F]/g, " ")
    .replace(/[’‘]/g, "'");
}

function splitAcrossLines(text: string, lineCount: number): string {
  if (lineCount <= 1) return text;
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < lineCount) return text;
  const out: string[] = [];
  let cursor = 0;
  for (let i = 0; i < lineCount; i++) {
    const remainingLines = lineCount - i;
    const remainingWords = words.length - cursor;
    const take = i === lineCount - 1
      ? remainingWords
      : Math.max(1, Math.round(remainingWords / remainingLines));
    out.push(words.slice(cursor, cursor + take).join(" "));
    cursor += take;
  }
  return out.join("\n");
}

export function translateText(
  raw: string,
  lang: LanguageData,
  rng: () => number,
  layerName?: string,
  typeOverride?: LayerTypeOverride,
  ancestorPath?: string,
  customLibrary?: LocalLibrary
): TranslateResult {
  const original = raw;
  const cleaned = cleanTextInput(raw);
  const text = cleaned.trim();
  const w = WORDS[lang.code];
  const done = (t: string, status: TranslateStatus, confidence: number, kind: string): TranslateResult =>
    ({ original, text: t, status, confidence, kind });

  if (!text) return done(raw, "kept", 1, "empty");

  if (typeOverride && typeOverride !== "auto") {
    const overridden = applyTypeOverride(raw, lang, rng, typeOverride);
    if (overridden) return overridden;
  }

  // 0. User's offline local library (saved in clientStorage) takes top priority.
  if (customLibrary) {
    const entry = customLibrary[normalizePhrase(text)];
    const custom = entry ? entry[lang.code] : undefined;
    if (custom && custom.trim().length > 0) {
      return done(custom.trim(), "translated", 1, "local-library");
    }
  }

  // 0a. Multiline blocks (including Figma soft line breaks \u2028 / \r\n):
  // First try reading wrapped lines as ONE joined phrase (e.g. "Already have\nan account?"),
  // unless it looks like an address or mixes Latin + non-Latin scripts.
  // Otherwise translate line by line, keeping non-Latin lines intact.
  if (cleaned.includes("\n")) {
    const lines = cleaned.split("\n");
    const nonEmpty = lines.map((l) => l.trim()).filter(Boolean);
    const allHaveLatin = nonEmpty.length > 0 && nonEmpty.every((l) => /[A-Za-z]/.test(l));
    const hasAddressLine = nonEmpty.some((l) => looksLikeAddress(l) || /^(deliver to|ship to|address|home|work|office)\b/i.test(l));
    if (allHaveLatin && !hasAddressLine && nonEmpty.length <= 4) {
      const joined = nonEmpty.join(" ");
      const wholeCustom = customLibrary?.[normalizePhrase(joined)]?.[lang.code];
      const wholePhrase = lookupPhrase(joined);
      if (wholeCustom && wholeCustom.trim()) {
        return done(splitAcrossLines(wholeCustom.trim(), nonEmpty.length), "translated", 1, "multiline-whole");
      }
      if (wholePhrase) {
        return done(
          splitAcrossLines(wholePhrase.translations[lang.code], nonEmpty.length),
          "translated",
          wholePhrase.confidence,
          "multiline-whole"
        );
      }
      const wholeJoined = translateText(joined, lang, rng, layerName, undefined, ancestorPath, customLibrary);
      if (wholeJoined.status !== "review" && wholeJoined.kind !== "unknown") {
        return done(
          splitAcrossLines(wholeJoined.text, nonEmpty.length),
          wholeJoined.status,
          wholeJoined.confidence,
          "multiline-whole:" + wholeJoined.kind
        );
      }
    }

    const results = lines.map((line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return null;
      // If a line already contains non-Latin script and no Latin words, keep as-is.
      if (!/[A-Za-z]/.test(trimmedLine)) {
        return done(line, "kept", 1, "non-latin-line");
      }
      return translateText(trimmedLine, lang, rng, undefined, undefined, ancestorPath, customLibrary);
    });
    const out = results.map((r, i) => (r ? r.text : lines[i])).join("\n");
    const active = results.filter(Boolean) as TranslateResult[];
    const anyChanged = active.some((r) => r.status === "translated" || r.status === "pattern" || r.status === "locale");
    const allResolved = active.every((r) => r.status !== "review");
    const status: TranslateStatus = !allResolved
      ? (anyChanged ? "translated" : "review")
      : active.some((r) => r.status === "locale") ? "locale"
      : active.some((r) => r.status === "pattern") ? "pattern"
      : active.some((r) => r.status === "translated") ? "translated" : "kept";
    const confidence = active.length > 0 ? Math.min(...active.map((r) => r.confidence)) : 1;
    return done(out, status, confidence, "multiline");
  }

  // 0a2. Trailing chevron/arrow on action links ("See all →", "View all >")
  // or trailing required field marker ("Email *").
  const arrowMatch = text.match(/^(.+?)(\s*(?:→|›|»|>))$/);
  if (arrowMatch) {
    const inner = translateText(arrowMatch[1].trim(), lang, rng, layerName, undefined, ancestorPath, customLibrary);
    if (inner.status !== "review") {
      return done(inner.text + arrowMatch[2], inner.status, inner.confidence, inner.kind);
    }
  }
  const starMatch = text.match(/^(.+?)(\s*\*+)$/);
  if (starMatch) {
    const inner = translateText(starMatch[1].trim(), lang, rng, layerName, undefined, ancestorPath, customLibrary);
    if (inner.status !== "review") {
      return done(inner.text + starMatch[2], inner.status, inner.confidence, inner.kind);
    }
  }
  // Trailing count badge ("Courses (12)", "Notifications (3)", "Cart (2)").
  const countSuffix = text.match(/^(.+?)\s*\((\d+(?:[,.]\d+)?)\)$/);
  if (countSuffix) {
    const inner = translateText(countSuffix[1].trim(), lang, rng, layerName, undefined, ancestorPath, customLibrary);
    if (inner.status !== "review") {
      return done(inner.text + " (" + countSuffix[2] + ")", inner.status, inner.confidence, inner.kind);
    }
  }
  // Leading emoji, checkmark, bullet or + icon ("✓ Verified", "+ Add new", "🔥 Trending").
  const leadSymbol = text.match(/^([^\w\s₹$]+(?:\s+))\s*(.+)$/);
  if (leadSymbol && /[A-Za-z]/.test(leadSymbol[2])) {
    const inner = translateText(leadSymbol[2].trim(), lang, rng, layerName, undefined, ancestorPath, customLibrary);
    if (inner.status !== "review") {
      return done(leadSymbol[1] + inner.text, inner.status, inner.confidence, inner.kind);
    }
  }

  // 0a3. Compound metadata rows separated by bullet or pipe ("30 mins • 2.5 km away").
  if (/\s*[•|]\s*/.test(text) && !text.includes("\n")) {
    const parts = text.split(/(\s*[•|]\s*)/);
    let anyTranslated = false;
    let allResolved = true;
    const rebuilt: string[] = [];
    let bestStatus: TranslateStatus = "kept";
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 1) {
        rebuilt.push(parts[i]);
        continue;
      }
      const part = parts[i].trim();
      if (!part) {
        rebuilt.push(parts[i]);
        continue;
      }
      const r = translateText(part, lang, rng, undefined, undefined, ancestorPath, customLibrary);
      rebuilt.push(r.text);
      if (r.status === "review") {
        allResolved = false;
      } else {
        anyTranslated = true;
        if (r.status === "locale") bestStatus = "locale";
        else if (r.status === "pattern" && bestStatus !== "locale") bestStatus = "pattern";
        else if (r.status === "translated" && bestStatus === "kept") bestStatus = "translated";
      }
    }
    if (anyTranslated) {
      return done(
        rebuilt.join(""),
        allResolved ? bestStatus : "review",
        allResolved ? 0.9 : 0.5,
        "compound"
      );
    }
  }

  // 0a4. Compound sentence pairs separated by "? " or "! "
  // (e.g. "Already have an account? Sign in", "Need help? Chat with us").
  const pairMatch = text.match(/^(.+?[?!])\s+(.+)$/);
  if (pairMatch) {
    const left = translateText(pairMatch[1], lang, rng, undefined, undefined, ancestorPath, customLibrary);
    const right = translateText(pairMatch[2], lang, rng, undefined, undefined, ancestorPath, customLibrary);
    if (left.status !== "review" || right.status !== "review") {
      const punct = pairMatch[1].slice(-1);
      const leftOut = left.text.endsWith(punct) ? left.text : left.text + punct;
      const allDone = left.status !== "review" && right.status !== "review";
      return done(
        leftOut + " " + right.text,
        allDone ? "translated" : "review",
        allDone ? Math.min(left.confidence, right.confidence) : 0.5,
        "sentence-pair"
      );
    }
  }

  // 0a5. Prefix action phrases followed by a brand/app/target name
  // (e.g. "Sign in to Teachers Connect", "Welcome to Lipi").
  const prefixMatch = text.match(/^(sign in to|sign up to|log in to|login to|continue to|welcome to|go to|back to|powered by)\s+(.+)$/i);
  if (prefixMatch) {
    const prefixEntry = lookupPhrase(prefixMatch[1]);
    if (prefixEntry) {
      return done(
        prefixEntry.translations[lang.code] + " " + prefixMatch[2].trim(),
        "translated",
        prefixEntry.confidence,
        "prefix-phrase"
      );
    }
  }

  // 0b. Labelled values: "Delivery partner: Ramesh", "Doctor: Dr. Sharma",
  // "Deliver to: Flat 4B, MG Road...", "Name: John Smith", "Teacher: Anita".
  const labelled = text.match(/^(deliver to|ship to|billing address|delivery address|address|sender|receiver|delivery partner|doctor|teacher|instructor|tutor|mentor|faculty|professor|student|learner|parent|guardian|patient|customer|name|from|to)\s*[:\-]\s*(.+)$/i);
  if (labelled) {
    const labelEn = labelled[1];
    const value = labelled[2].trim();
    const labelPhrase = lookupPhrase(labelEn);
    const label = labelPhrase ? labelPhrase.translations[lang.code] : labelEn;
    const addressLabel = /deliver|ship|address/i.test(labelEn);
    if (addressLabel || looksLikeAddress(value)) {
      return done(
        label + ": " + generateMatchedAddress(lang, rng, value.length, /[1-9]\d{5}/.test(value)),
        "locale",
        0.95,
        "labelled-address"
      );
    }
    const titleMatch = value.match(/^(dr|mr|mrs|ms|prof)\.?\s+/i);
    const title = titleMatch ? TITLES[lang.code][titleMatch[1].toLowerCase()] + " " : "";
    return done(label + ": " + title + localName(lang, rng, false, value.length), "locale", 0.9, "labelled-name");
  }

  // 0c. Saved address cards: "Home - Flat 4B, MG Road, Bengaluru 560001".
  const savedCard = text.match(/^(home|work|office)\s*[-–:]\s*(.+)$/i);
  if (savedCard && looksLikeAddress(savedCard[2])) {
    const labelPhrase = lookupPhrase(savedCard[1]);
    const label = labelPhrase ? labelPhrase.translations[lang.code] : savedCard[1];
    return done(
      label + " - " + generateMatchedAddress(lang, rng, savedCard[2].length, /[1-9]\d{5}/.test(savedCard[2])),
      "locale",
      0.95,
      "saved-address-card"
    );
  }

  // 1. Phrasebook, exact after normalisation.
  const phrase = lookupPhrase(text);
  if (phrase) {
    return done(phrase.translations[lang.code], "translated", phrase.confidence, "phrase:" + phrase.category);
  }

  // 1b. Multi-term phrases joined by " / " or " & " (e.g. "Login / Sign up",
  // "Activity / Progress", "Help & Support") when not a URL/price/fraction.
  if (/\s*[\/&]\s*/.test(text) && !/^https?:\/\//i.test(text) && !/[₹$\d]\s*\/\s*[A-Za-z0-9]/.test(text)) {
    const parts = text.split(/(\s*[\/&]\s*)/);
    if (parts.length >= 3) {
      const terms: TranslateResult[] = [];
      let allResolved = true;
      for (let i = 0; i < parts.length; i += 2) {
        const p = parts[i].trim();
        if (!p) { allResolved = false; break; }
        const r = translateText(p, lang, rng, undefined, undefined, ancestorPath, customLibrary);
        if (r.status === "review") { allResolved = false; break; }
        terms.push(r);
      }
      if (allResolved && terms.length >= 2) {
        let out = "";
        let ti = 0;
        for (let i = 0; i < parts.length; i++) {
          if (i % 2 === 1) out += parts[i];
          else out += terms[ti++].text;
        }
        return done(out, "translated", 0.85, "multi-term");
      }
    }
  }

  // 2. Locale content that should become local, not translated.
  if (/^[a-z0-9._-]+@(okhdfcbank|okicici|okaxis|oksbi|paytm|ybl|upi)$/i.test(text)) {
    return done(makeUpiId(pick(rng, lang.latinNames), 100 + Math.floor(rng() * 900), Math.floor(rng() * 7)), "locale", 1, "upi");
  }
  if (/^\+?91[\s-]?[6-9]\d{4}[\s-]?\d{5}$/.test(text) || /^[6-9]\d{9}$/.test(text.replace(/[\s-]/g, ""))) {
    const first = String(6 + Math.floor(rng() * 4));
    let rest = "";
    for (let i = 0; i < 9; i++) rest += String(Math.floor(rng() * 10));
    return done(formatPhone(first + rest), "locale", 1, "phone");
  }
  if (/^[1-9]\d{5}$/.test(text)) {
    return done(generateLocalAddress(lang, rng).pin, "locale", 1, "pin");
  }
  // Full or partial addresses become length-matched local addresses.
  if (looksLikeAddress(text)) {
    const hasPin = /[1-9]\d{5}/.test(text);
    return done(generateMatchedAddress(lang, rng, text.length, hasPin), "locale", 0.95, "address");
  }
  // "Locality, City PIN" and "City, State" / "City PIN" lines.
  const localityCity = text.match(/^(.+?),\s*([A-Za-z ]+?)\s*[-–]?\s*([1-9]\d{5})$/);
  if (localityCity && KNOWN_CITIES_EN.includes(localityCity[2].trim().toLowerCase())) {
    const a = generateLocalAddress(lang, rng);
    return done(a.area + ", " + a.city + " " + a.pin, "locale", 0.95, "locality-city");
  }
  const cityLine = text.match(/^([A-Za-z ]+?)(?:,\s*([A-Za-z ]+?))?(?:\s*[-–]?\s*([1-9]\d{5}))?$/);
  if (cityLine && KNOWN_CITIES_EN.includes(cityLine[1].trim().toLowerCase())) {
    const a = generateLocalAddress(lang, rng);
    let out = a.city;
    if (cityLine[2]) out += ", " + a.state;
    if (cityLine[3]) out += " " + a.pin;
    return done(out, "locale", 0.95, "city");
  }

  // 3. Patterns with numbers.
  let m: RegExpMatchArray | null;
  if ((m = text.match(/^(\d+(?:\.\d+)?)%\s*off(?:\s+up to\s*[₹$]?\s*([\d,]+(?:\.\d+)?))?$/i))) {
    let out = m[1] + "% " + w.off;
    if (m[2]) out += ", " + formatRupees(parseAmount(m[2])) + " " + w.upTo;
    return done(out, "pattern", 1, "percent-off");
  }
  if ((m = text.match(/^(\d+)\s*(?:minutes?|mins?)\s+ago$/i))) {
    return done(m[1] + " " + w.minutesAgo, "pattern", 1, "minutes-ago");
  }
  if ((m = text.match(/^(\d+)\s*(?:hours?|hrs?)\s+ago$/i))) {
    return done(m[1] + " " + w.hoursAgo, "pattern", 1, "hours-ago");
  }
  if ((m = text.match(/^(\d+)\s*days?\s+ago$/i))) {
    return done(m[1] + " " + w.daysAgo, "pattern", 1, "days-ago");
  }
  if ((m = text.match(/^(\d+)\s*days?\s+left$/i))) {
    return done(m[1] + " " + w.daysLeft, "pattern", 0.95, "days-left");
  }
  if ((m = text.match(/^starting\s+(?:at|from)\s*[₹$]?\s*([\d,]+(?:\.\d+)?)$/i))) {
    return done(formatRupees(parseAmount(m[1])) + " " + w.startingAt, "pattern", 0.9, "starting-at");
  }
  if ((m = text.match(/^up to\s+(\d+(?:\.\d+)?)%\s*cashback$/i))) {
    return done(m[1] + "% " + w.upTo + " " + w.cashback, "pattern", 0.9, "cashback");
  }
  if ((m = text.match(/^flat\s*[₹$]?\s*([\d,]+(?:\.\d+)?)\s*off$/i))) {
    return done(w.flat + " " + formatRupees(parseAmount(m[1])) + " " + w.off, "pattern", 0.9, "flat-off");
  }
  if ((m = text.match(/^buy\s+(\d+)\s+get\s+(\d+)\s+free$/i))) {
    return done(m[1] + " " + w.buyWord + ", " + m[2] + " " + w.freeWord, "pattern", 0.9, "buy-get-free");
  }
  if ((m = text.match(/^(?:rating\s+)?(\d+(?:\.\d+)?)\s+out of\s+5$/i))) {
    return done(w.ratingWord + " " + m[1] + "/5", "pattern", 0.95, "rating-out-of-5");
  }
  if ((m = text.match(/^opens\s+at\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm))$/i))) {
    return done(w.opensAt + " " + localizeTime(m[1], lang.code), "pattern", 0.9, "opens-at");
  }
  if ((m = text.match(/^closes\s+at\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm))$/i))) {
    return done(w.closesAt + " " + localizeTime(m[1], lang.code), "pattern", 0.9, "closes-at");
  }
  if ((m = text.match(/^(\d+(?:\.\d+)?)\s*%\s*(?:complete|completed|done)$/i))) {
    return done(m[1] + "% " + w.completeWord, "pattern", 0.95, "percent-complete");
  }
  if ((m = text.match(/^(step|page)\s+(\d+)\s+of\s+(\d+)$/i))) {
    const label = m[1].toLowerCase() === "step" ? w.stepWord : w.pageWord;
    return done(label + " " + m[2] + (w.ofWord === "/" ? "/" : " " + w.ofWord + " ") + m[3], "pattern", 0.95, "step-of");
  }
  if ((m = text.match(/^(\d+)\s*h(?:rs?)?\s*(\d+)\s*m(?:ins?)?$/i))) {
    return done(m[1] + w.hrShort + " " + m[2] + w.minShort, "pattern", 0.95, "duration-hm");
  }
  if ((m = text.match(/^(\d+)\s*(?:mins?|minutes?)\s+(left|read)$/i))) {
    const suffix = m[2].toLowerCase() === "left" ? w.leftWord : w.readWord;
    return done(m[1] + " " + w.mins + " " + suffix, "pattern", 0.9, "mins-suffix");
  }
  if ((m = text.match(/^([\d,]+(?:\.\d+)?[kKmM]?)\s+(courses|lessons|videos|quizzes|students|teachers|modules|topics|points|days|weeks|months|results|reviews|likes|views|comments|followers|following|members|batches|classes|certificates|assignments)$/i))) {
    const nounPhrase = lookupPhrase(m[2]);
    if (nounPhrase) {
      return done(m[1] + " " + nounPhrase.translations[lang.code], "pattern", 0.95, "count-noun");
    }
  }
  if ((m = text.match(/^only\s+(\d+)\s+left(?:\s+in stock)?$/i))) {
    return done(m[1] + " " + w.onlyLeft, "pattern", 0.9, "only-left");
  }
  if ((m = text.match(/^(\d+)\s+(items?|products?)$/i))) {
    return done(m[1] + " " + (m[1] === "1" ? w.item : w.items), "pattern", 1, "item-count");
  }
  if ((m = text.match(/^(?:eta|estimated time)\s*:?\s*(\d+)\s*(mins?|minutes?)$/i))) {
    return done(w.eta + ": " + m[1] + " " + (m[1] === "1" ? w.min : w.mins), "pattern", 0.9, "eta");
  }
  if ((m = text.match(/^arrives\s+in\s+(\d+)\s*(mins?|minutes?)$/i))) {
    return done(m[1] + " " + (m[1] === "1" ? w.min : w.mins) + " " + w.arrivesIn, "pattern", 0.9, "arrives-in");
  }
  if ((m = text.match(/^(delivered|ordered)\s+on\s+(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})$/i))) {
    const monthIdx = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(m[3].toLowerCase());
    const prefix = m[1].toLowerCase() === "delivered" ? w.deliveredOn : w.orderedOn;
    return done(prefix + " " + m[2] + " " + MONTHS[lang.code][monthIdx] + " " + m[4], "pattern", 0.95, "status-date");
  }
  if ((m = text.match(/^save\s+(\d+(?:\.\d+)?)%$/i))) {
    return done(m[1] + "% " + w.save, "pattern", 0.95, "save-percent");
  }
  if ((m = text.match(/^[₹$]\s*([\d,]+(?:\.\d+)?)\s*\/\s*(mo|month|yr|year)$/i))) {
    const unit = /^mo/i.test(m[2]) ? w.perMonth : w.perYear;
    return done(formatRupees(parseAmount(m[1])) + "/" + unit, "pattern", 0.95, "money-recurring");
  }
  if ((m = text.match(/^delivery in\s+(\d+)\s*(mins?|minutes?)$/i))) {
    return done(m[1] + " " + (m[1] === "1" ? w.min : w.mins) + " " + w.deliveryIn, "pattern", 0.9, "delivery-in");
  }
  if ((m = text.match(/^(\d+)\s*(mins?|minutes?)$/i))) {
    return done(m[1] + " " + (m[1] === "1" ? w.min : w.mins), "pattern", 1, "minutes");
  }
  if ((m = text.match(/^(\d+(?:\.\d+)?)\s*km\s+away$/i))) {
    return done(m[1] + " " + w.kmAway, "pattern", 1, "distance");
  }
  if ((m = text.match(/^free delivery (?:on orders )?above\s*[₹$]?\s*([\d,]+(?:\.\d+)?)$/i))) {
    return done(formatRupees(parseAmount(m[1])) + " " + w.freeAbove, "pattern", 0.9, "free-above");
  }
  if ((m = text.match(/^save\s*[₹$]?\s*([\d,]+(?:\.\d+)?)$/i))) {
    return done(formatRupees(parseAmount(m[1])) + " " + w.save, "pattern", 0.9, "save-amount");
  }
  if ((m = text.match(/^(total|to pay|amount payable)\s*:?\s*[₹$]?\s*([\d,]+(?:\.\d+)?)$/i))) {
    return done(w.total + " " + formatRupees(parseAmount(m[2])), "pattern", 1, "total-amount");
  }
  if ((m = text.match(/^qty\s*:?\s*(\d+)$/i))) {
    return done(w.qty + ": " + m[1], "pattern", 1, "qty");
  }
  if ((m = text.match(/^(?:your\s+)?otp\s*(?:is|:)?\s*(\d{4,8})\.?\s*(?:do not share.*)?$/i))) {
    return done(w.otpIs + " " + m[1] + ". " + w.doNotShare + ".", "pattern", 0.95, "otp");
  }
  if ((m = text.match(/^order\s*(?:id|no\.?|#)\s*:?\s*#?([A-Za-z0-9-]+)$/i))) {
    return done(w.orderId + ": " + m[1], "pattern", 1, "order-id");
  }
  if ((m = text.match(/^arriving\s+(?:by\s+)?(today|tomorrow)(?:,?\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)))?$/i))) {
    const day = m[1].toLowerCase() === "today" ? w.today : w.tomorrow;
    let out = day + " " + w.arrivingBy;
    if (m[2]) out += ", " + localizeTime(m[2], lang.code);
    return done(out, "pattern", 0.9, "arriving");
  }
  if ((m = text.match(/^(hi|hello|hey|welcome back|welcome|good morning|good afternoon|good evening)[,!]?\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)[!.]?$/i))) {
    const candidate = m[2].trim();
    const candidateWords = candidate.split(/\s+/);
    const firstWordLower = candidateWords[0].toLowerCase();
    const isRealGreetingName =
      !NON_GREETING_NAMES.has(firstWordLower) &&
      (candidateWords.length === 1
        ? looksLikeFirstName(candidate, layerName, ancestorPath)
        : looksLikeFullName(candidate, layerName, ancestorPath));
    if (isRealGreetingName) {
      const key = m[1].toLowerCase();
      const greetPhrase = lookupPhrase(m[1]);
      const greet = key === "welcome back" ? w.welcomeBack
        : greetPhrase ? greetPhrase.translations[lang.code] : w.hi;
      return done(greet + ", " + localName(lang, rng, true, candidate.length), "pattern", 0.9, "greeting");
    }
  }
  if ((m = text.match(/^(\d+(?:\.\d+)?)\s*\(([\d,]+)\s*(?:ratings?|reviews?)\)$/i))) {
    return done(m[1] + " (" + formatIndianNumber(parseAmount(m[2])) + " " + w.ratings + ")", "pattern", 0.9, "rating");
  }
  // Dates: 12 Jan 2026 / Jan 12, 2026 / 12/01/2026 stays numeric.
  if ((m = text.match(/^(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})$/i))) {
    const monthIdx = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(m[2].toLowerCase());
    return done(m[1] + " " + MONTHS[lang.code][monthIdx] + " " + m[3], "pattern", 1, "date");
  }
  if ((m = text.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})$/i))) {
    const monthIdx = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(m[1].toLowerCase());
    return done(m[2] + " " + MONTHS[lang.code][monthIdx] + " " + m[3], "pattern", 1, "date");
  }
  if ((m = text.match(/^(\d{1,2}:\d{2})\s*(am|pm)$/i))) {
    return done(localizeTime(text, lang.code), "pattern", 1, "time");
  }
  // Money anywhere as the whole string, with optional strike or per unit.
  if ((m = text.match(/^[₹$]\s*([\d,]+(?:\.\d+)?)$/)) || (m = text.match(/^(?:rs\.?|inr)\s*([\d,]+(?:\.\d+)?)$/i))) {
    return done(formatRupees(parseAmount(m[1])), "pattern", 1, "money");
  }
  if (/^[\d,]+(\.\d+)?%?$/.test(text)) {
    const pct = text.endsWith("%");
    const num = parseAmount(text.replace("%", ""));
    return done(formatIndianNumber(num) + (pct ? "%" : ""), "kept", 1, "number");
  }
  if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(text) || /^https?:\/\//i.test(text)) {
    return done(text, "kept", 1, "email-or-url");
  }
  if (/^[^A-Za-z]+$/.test(text)) {
    return done(text, "kept", 1, "symbols");
  }

  // 4. Person names: titled names, explicit avatar initials, known first
  // names, and validated full names (or layers whose Figma name clearly
  // marks them as a person name). Random Title Case UI headings like
  // "Order Summary" or "Credit Card" fall through to review instead of
  // becoming random people.
  const titled = text.match(/^(dr|mr|mrs|ms|prof)\.?\s+([A-Z][a-zA-Z.'-]*(?:\s+[A-Z][a-zA-Z.'-]*){0,2})$/i);
  if (titled) {
    const title = TITLES[lang.code][titled[1].toLowerCase()];
    return done(title + " " + localName(lang, rng, false, titled[2].length), "locale", 0.9, "titled-name");
  }
  if (isLikelyAvatarInitials(text, layerName, ancestorPath)) {
    const latin = pick(rng, lang.latinNames);
    const initials = latin.split(".").map((part) => part[0].toUpperCase()).join("");
    return done(initials.slice(0, Math.max(1, text.length)), "locale", 0.85, "initials");
  }
  if (looksLikeFirstName(text, layerName, ancestorPath)) {
    return done(localName(lang, rng, true, text.length), "locale", 0.85, "first-name");
  }
  if (looksLikeFullName(text, layerName, ancestorPath)) {
    return done(localName(lang, rng, false, text.length), "locale", 0.85, "name");
  }

  // 4b. Lightweight offline phrase composer for [modifier] + [noun] pairs
  // using our built-in local phrasebook (e.g. "Upcoming classes", "Saved lessons").
  const composed = composeLocalPhrase(text, lang.code);
  if (composed) {
    return done(composed, "translated", 0.75, "composed");
  }

  // 5. Unknown English. Keep it, flag for review. Never mangle.
  return done(text, "review", 0, "unknown");
}

function localizeTime(raw: string, code: LanguageCode): string {
  const m = raw.trim().match(/^(\d{1,2}(?::\d{2})?)\s*(am|pm)$/i);
  if (!m) return raw;
  const w = WORDS[code];
  return m[1] + " " + (m[2].toLowerCase() === "am" ? w.am : w.pm);
}

export interface PlannedTranslation {
  id: string;
  name: string;
  original: string;
  text: string;
  status: TranslateStatus;
  confidence: number;
  kind: string;
}

export function planTranslations(
  nodes: { id: string; name: string; characters: string; typeOverride?: LayerTypeOverride; ancestorPath?: string }[],
  lang: LanguageData,
  seed: number,
  customLibrary?: LocalLibrary
): PlannedTranslation[] {
  const rng = mulberry32(seed);
  const usedNames = new Set<string>();
  return nodes
    .filter((n) => n.characters.trim().length > 0)
    .map((n) => {
      let r = translateText(n.characters, lang, rng, n.name, n.typeOverride, n.ancestorPath, customLibrary);
      // Different layers should usually get different people. Re-roll
      // a repeated name a few times; seeded rng keeps it stable.
      const isNameKind =
        r.kind === "name" || r.kind === "titled-name" || r.kind === "labelled-name" ||
        r.kind === "manual:name";
      let tries = 0;
      while (isNameKind && usedNames.has(r.text) && tries < 6) {
        r = translateText(n.characters, lang, rng, n.name, n.typeOverride, n.ancestorPath, customLibrary);
        tries++;
      }
      if (isNameKind) {
        usedNames.add(r.text);
      }
      return {
        id: n.id, name: n.name, original: n.characters,
        text: r.text, status: r.status, confidence: r.confidence, kind: r.kind,
      };
    });
}

export interface TranslationReport {
  total: number;
  translated: number;
  pattern: number;
  locale: number;
  kept: number;
  review: PlannedTranslation[];
}

export function buildReport(plan: PlannedTranslation[]): TranslationReport {
  const report: TranslationReport = {
    total: plan.length, translated: 0, pattern: 0, locale: 0, kept: 0, review: [],
  };
  for (const item of plan) {
    if (item.status === "translated") report.translated++;
    else if (item.status === "pattern") report.pattern++;
    else if (item.status === "locale") report.locale++;
    else if (item.status === "kept") report.kept++;
    else report.review.push(item);
  }
  return report;
}
