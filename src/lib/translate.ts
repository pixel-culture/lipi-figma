import { LanguageCode, LanguageData, generateLocalAddress, formatAddress } from "./datasets";
import { formatIndianNumber, formatPhone, formatRupees, makeUpiId } from "./format";
import { lookupPhrase } from "./phrasebook";
import { mulberry32, pick } from "./picker";

// Translation engine, honest about what it is:
// 1. Phrasebook lookup for common app strings (natural app phrasing).
// 2. Pattern translation for dynamic strings (prices, percents, counts,
//    delivery times, OTP messages, greetings with names).
// 3. Locale content swap for names, addresses, phones, UPI ids, PINs.
// 4. Anything else is kept as is and reported as needing review.
//    We never silently mangle a string we do not understand.
// Fully offline. No network, no API key in v1.

export type TranslateStatus = "translated" | "pattern" | "locale" | "kept" | "review";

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
  ml: { items: "സാധനങ്ങൾ", item: "സാധനം", off: "കിഴിവ്", mins: "മിനിറ്റ്", min: "മിനിറ്റ്", kmAway: "കി.മീ അകലെ", save: "ലാഭിക്കുക", onlyLeft: "മാത്രം ബാക്കി", freeAbove: "മുകളിൽ സൗജന്യ ഡെലിവറി", deliveryIn: "ഡെലിവറി", arrivingBy: "എത്തുന്നത്", qty: "എണ്ണം", total: "ആകെ", hi: "ഹായ്", hello: "ഹലോ", welcomeBack: "വീണ്ടും സ്വാഗതം", otpIs: "നിങ്ങളുടെ OTP", doNotShare: "ആരുമായും പങ്കിടരുത്", am: "രാവിലെ", pm: "വൈകുന്നേരം", today: "ഇന്ന്", tomorrow: "നാളെ", orderId: "ഓർഡർ ഐഡി", upTo: "വരെ", ratings: "റേറ്റിംഗുകൾ" , minutesAgo: "മിനിറ്റ് മുമ്പ്", hoursAgo: "മണിക്കൂർ മുമ്പ്", daysAgo: "ദിവസം മുമ്പ്", daysLeft: "ദിവസം ബാക്കി", startingAt: "മുതൽ", cashback: "ക്യാഷ്ബാക്ക്", flat: "ഫ്ലാറ്റ്", buyWord: "വാങ്ങൂ", freeWord: "സൗജന്യം", ratingWord: "റേറ്റിംഗ്", opensAt: "തുറക്കുന്നത്", closesAt: "അടയ്ക്കുന്നത്" },
  hi: { items: "आइटम", item: "आइटम", off: "छूट", mins: "मिनट", min: "मिनट", kmAway: "कि.मी. दूर", save: "बचाएं", onlyLeft: "ही बचे हैं", freeAbove: "से ऊपर मुफ़्त डिलीवरी", deliveryIn: "डिलीवरी", arrivingBy: "पहुंचेगा", qty: "मात्रा", total: "कुल", hi: "नमस्ते", hello: "नमस्ते", welcomeBack: "वापस स्वागत है", otpIs: "आपका OTP है", doNotShare: "किसी के साथ साझा न करें", am: "सुबह", pm: "शाम", today: "आज", tomorrow: "कल", orderId: "ऑर्डर आईडी", upTo: "तक", ratings: "रेटिंग" , minutesAgo: "मिनट पहले", hoursAgo: "घंटे पहले", daysAgo: "दिन पहले", daysLeft: "दिन बचे हैं", startingAt: "से शुरू", cashback: "कैशबैक", flat: "फ्लैट", buyWord: "खरीदें", freeWord: "मुफ़्त पाएं", ratingWord: "रेटिंग", opensAt: "खुलता है", closesAt: "बंद होता है" },
  ta: { items: "பொருட்கள்", item: "பொருள்", off: "தள்ளுபடி", mins: "நிமிடங்கள்", min: "நிமிடம்", kmAway: "கி.மீ தொலைவில்", save: "சேமிக்கவும்", onlyLeft: "மட்டுமே மீதம்", freeAbove: "மேல் இலவச டெலிவரி", deliveryIn: "டெலிவரி", arrivingBy: "வந்து சேரும்", qty: "அளவு", total: "மொத்தம்", hi: "வணக்கம்", hello: "வணக்கம்", welcomeBack: "மீண்டும் வரவேற்கிறோம்", otpIs: "உங்கள் OTP", doNotShare: "யாருடனும் பகிர வேண்டாம்", am: "காலை", pm: "மாலை", today: "இன்று", tomorrow: "நாளை", orderId: "ஆர்டர் ஐடி", upTo: "வரை", ratings: "மதிப்பீடுகள்" , minutesAgo: "நிமிடங்களுக்கு முன்", hoursAgo: "மணி நேரத்திற்கு முன்", daysAgo: "நாட்களுக்கு முன்", daysLeft: "நாட்கள் மீதம்", startingAt: "முதல்", cashback: "கேஷ்பேக்", flat: "நேரடி", buyWord: "வாங்கினால்", freeWord: "இலவசம்", ratingWord: "மதிப்பீடு", opensAt: "திறக்கும் நேரம்", closesAt: "மூடும் நேரம்" },
  te: { items: "వస్తువులు", item: "వస్తువు", off: "తగ్గింపు", mins: "నిమిషాలు", min: "నిమిషం", kmAway: "కి.మీ దూరంలో", save: "ఆదా చేయండి", onlyLeft: "మాత్రమే మిగిలాయి", freeAbove: "పైన ఉచిత డెలివరీ", deliveryIn: "డెలివరీ", arrivingBy: "చేరుతుంది", qty: "పరిమాణం", total: "మొత్తం", hi: "నమస్కారం", hello: "నమస్కారం", welcomeBack: "మళ్లీ స్వాగతం", otpIs: "మీ OTP", doNotShare: "ఎవరితోనూ పంచుకోవద్దు", am: "ఉదయం", pm: "సాయంత్రం", today: "ఈరోజు", tomorrow: "రేపు", orderId: "ఆర్డర్ ఐడీ", upTo: "వరకు", ratings: "రేటింగులు" , minutesAgo: "నిమిషాల క్రితం", hoursAgo: "గంటల క్రితం", daysAgo: "రోజుల క్రితం", daysLeft: "రోజులు మిగిలాయి", startingAt: "నుంచి ప్రారంభం", cashback: "క్యాష్‌బ్యాక్", flat: "ఫ్లాట్", buyWord: "కొంటే", freeWord: "ఉచితం", ratingWord: "రేటింగ్", opensAt: "తెరిచే సమయం", closesAt: "మూసే సమయం" },
  kn: { items: "ವಸ್ತುಗಳು", item: "ವಸ್ತು", off: "ರಿಯಾಯಿತಿ", mins: "ನಿಮಿಷಗಳು", min: "ನಿಮಿಷ", kmAway: "ಕಿ.ಮೀ ದೂರದಲ್ಲಿ", save: "ಉಳಿಸಿ", onlyLeft: "ಮಾತ್ರ ಉಳಿದಿವೆ", freeAbove: "ಮೇಲೆ ಉಚಿತ ವಿತರಣೆ", deliveryIn: "ವಿತರಣೆ", arrivingBy: "ತಲುಪುತ್ತದೆ", qty: "ಪ್ರಮಾಣ", total: "ಒಟ್ಟು", hi: "ನಮಸ್ಕಾರ", hello: "ನಮಸ್ಕಾರ", welcomeBack: "ಮತ್ತೆ ಸ್ವಾಗತ", otpIs: "ನಿಮ್ಮ OTP", doNotShare: "ಯಾರೊಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ", am: "ಬೆಳಿಗ್ಗೆ", pm: "ಸಂಜೆ", today: "ಇಂದು", tomorrow: "ನಾಳೆ", orderId: "ಆರ್ಡರ್ ಐಡಿ", upTo: "ವರೆಗೆ", ratings: "ರೇಟಿಂಗ್‌ಗಳು" , minutesAgo: "ನಿಮಿಷಗಳ ಹಿಂದೆ", hoursAgo: "ಗಂಟೆಗಳ ಹಿಂದೆ", daysAgo: "ದಿನಗಳ ಹಿಂದೆ", daysLeft: "ದಿನಗಳು ಉಳಿದಿವೆ", startingAt: "ಇಂದ ಪ್ರಾರಂಭ", cashback: "ಕ್ಯಾಶ್‌ಬ್ಯಾಕ್", flat: "ಫ್ಲಾಟ್", buyWord: "ಖರೀದಿಸಿ", freeWord: "ಉಚಿತ", ratingWord: "ರೇಟಿಂಗ್", opensAt: "ತೆರೆಯುವ ಸಮಯ", closesAt: "ಮುಚ್ಚುವ ಸಮಯ" },
  bn: { items: "আইটেম", item: "আইটেম", off: "ছাড়", mins: "মিনিট", min: "মিনিট", kmAway: "কি.মি. দূরে", save: "বাঁচান", onlyLeft: "টিই বাকি", freeAbove: "এর উপরে ফ্রি ডেলিভারি", deliveryIn: "ডেলিভারি", arrivingBy: "পৌঁছবে", qty: "পরিমাণ", total: "মোট", hi: "নমস্কার", hello: "নমস্কার", welcomeBack: "আবার স্বাগতম", otpIs: "আপনার OTP", doNotShare: "কারো সঙ্গে শেয়ার করবেন না", am: "সকাল", pm: "বিকেল", today: "আজ", tomorrow: "আগামীকাল", orderId: "অর্ডার আইডি", upTo: "পর্যন্ত", ratings: "রেটিং" , minutesAgo: "মিনিট আগে", hoursAgo: "ঘণ্টা আগে", daysAgo: "দিন আগে", daysLeft: "দিন বাকি", startingAt: "থেকে শুরু", cashback: "ক্যাশব্যাক", flat: "ফ্ল্যাট", buyWord: "কিনলে", freeWord: "ফ্রি", ratingWord: "রেটিং", opensAt: "খোলার সময়", closesAt: "বন্ধের সময়" },
  mr: { items: "वस्तू", item: "वस्तू", off: "सूट", mins: "मिनिटे", min: "मिनिट", kmAway: "कि.मी. दूर", save: "वाचवा", onlyLeft: "च शिल्लक", freeAbove: "वर मोफत डिलिव्हरी", deliveryIn: "डिलिव्हरी", arrivingBy: "पोहोचेल", qty: "प्रमाण", total: "एकूण", hi: "नमस्कार", hello: "नमस्कार", welcomeBack: "पुन्हा स्वागत आहे", otpIs: "तुमचा OTP", doNotShare: "कोणाशीही शेअर करू नका", am: "सकाळी", pm: "संध्याकाळी", today: "आज", tomorrow: "उद्या", orderId: "ऑर्डर आयडी", upTo: "पर्यंत", ratings: "रेटिंग" , minutesAgo: "मिनिटांपूर्वी", hoursAgo: "तासांपूर्वी", daysAgo: "दिवसांपूर्वी", daysLeft: "दिवस शिल्लक", startingAt: "पासून सुरू", cashback: "कॅशबॅक", flat: "फ्लॅट", buyWord: "घ्या", freeWord: "मोफत", ratingWord: "रेटिंग", opensAt: "उघडण्याची वेळ", closesAt: "बंद होण्याची वेळ" },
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

const COMMON_FIRST_NAMES = new Set([
  "priya","rahul","arjun","sneha","rohit","ananya","vikram","kavya","aditya","meera",
  "kiran","divya","manoj","pooja","sanjay","neha","amit","ritu","karthik","lakshmi",
  "aravind","suresh","anitha","rajesh","deepa","ramesh","shweta","nikhil","sruthi","rahul",
  "sachin","priyanka","rohan","snehal","akshay","vaibhav","arindam","sourav","rahul","ananya",
  "aarav","isha","kabir","anika","dev","tara","yash","naina","varun","shruti",
  "john","jane","michael","sarah","david","emma","james","mary","robert","lisa",
]);

function localName(lang: LanguageData, rng: () => number, firstOnly: boolean): string {
  const full = pick(rng, lang.names);
  return firstOnly ? full.split(" ")[0] : full;
}

function looksLikeAddress(text: string): boolean {
  if (/₹|%|\boff\b/i.test(text)) return false;
  if (/\b(house|flat|plot|door|street|road|nagar|layout|sector|apartment|floor|near|opp\.?|landmark|avenue|lane|marg|main)\b/i.test(text) && /\d/.test(text)) return true;
  if (/[1-9]\d{5}/.test(text) && text.includes(",")) return true;
  if (/^(flat|house|plot|door|apt\.?|apartment)\b/i.test(text) && /\d/.test(text)) return true;
  return false;
}

export function translateText(
  raw: string,
  lang: LanguageData,
  rng: () => number
): TranslateResult {
  const original = raw;
  const text = raw.trim();
  const w = WORDS[lang.code];
  const done = (t: string, status: TranslateStatus, confidence: number, kind: string): TranslateResult =>
    ({ original, text: t, status, confidence, kind });

  if (!text) return done(raw, "kept", 1, "empty");

  // 0a. Multiline blocks: address cards, "Deliver to" blocks, profile
  // headers. Translate line by line so names, labels and addresses in
  // the block each localise, keeping the line structure.
  if (text.includes("\n")) {
    const lines = text.split("\n");
    const results = lines.map((line) =>
      line.trim() ? translateText(line, lang, rng) : null);
    const out = results.map((r, i) => (r ? r.text : lines[i])).join("\n");
    const active = results.filter(Boolean) as TranslateResult[];
    const status: TranslateStatus = active.some((r) => r.status === "review")
      ? "review"
      : active.some((r) => r.status === "locale") ? "locale"
      : active.some((r) => r.status === "pattern") ? "pattern"
      : active.some((r) => r.status === "translated") ? "translated" : "kept";
    const confidence = Math.min(...active.map((r) => r.confidence));
    return done(out, status, confidence, "multiline");
  }

  // 0b. Labelled values: "Delivery partner: Ramesh", "Doctor: Dr. Sharma",
  // "Deliver to: Flat 4B, MG Road...", "Name: John Smith".
  const labelled = text.match(/^(deliver to|ship to|billing address|delivery address|address|sender|receiver|delivery partner|doctor|teacher|patient|customer|name|from|to)\s*[:\-]\s*(.+)$/i);
  if (labelled) {
    const labelEn = labelled[1];
    const value = labelled[2].trim();
    const labelPhrase = lookupPhrase(labelEn);
    const label = labelPhrase ? labelPhrase.translations[lang.code] : labelEn;
    const addressLabel = /deliver|ship|address/i.test(labelEn);
    if (addressLabel || looksLikeAddress(value)) {
      const a = generateLocalAddress(lang, rng);
      return done(label + ": " + formatAddress(a, true, true), "locale", 0.95, "labelled-address");
    }
    const titleMatch = value.match(/^(dr|mr|mrs|ms|prof)\.?\s+/i);
    const title = titleMatch ? TITLES[lang.code][titleMatch[1].toLowerCase()] + " " : "";
    return done(label + ": " + title + localName(lang, rng, false), "locale", 0.9, "labelled-name");
  }

  // 0c. Saved address cards: "Home - Flat 4B, MG Road, Bengaluru 560001".
  const savedCard = text.match(/^(home|work|office)\s*[-–:]\s*(.+)$/i);
  if (savedCard && looksLikeAddress(savedCard[2])) {
    const labelPhrase = lookupPhrase(savedCard[1]);
    const label = labelPhrase ? labelPhrase.translations[lang.code] : savedCard[1];
    const a = generateLocalAddress(lang, rng);
    return done(label + " - " + formatAddress(a, true, true), "locale", 0.95, "saved-address-card");
  }

  // 1. Phrasebook, exact after normalisation.
  const phrase = lookupPhrase(text);
  if (phrase) {
    return done(phrase.translations[lang.code], "translated", phrase.confidence, "phrase:" + phrase.category);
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
  // Full or partial addresses become proper local addresses: seeded
  // house or flat number, local street, real locality for the city,
  // city, state and a PIN from that locality's range.
  if (looksLikeAddress(text)) {
    const a = generateLocalAddress(lang, rng);
    const hasPin = /[1-9]\d{5}/.test(text);
    const commaCount = (text.match(/,/g) || []).length;
    const withCityState = commaCount >= 2 || hasPin;
    return done(formatAddress(a, withCityState, hasPin), "locale", 0.95, "address");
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
  if ((m = text.match(/^(\d+(?:\.\d+)?)%\s*off(?:\s+up to\s*[₹$]?\s*([\d,]+))?$/i))) {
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
  if ((m = text.match(/^only\s+(\d+)\s+left(?:\s+in stock)?$/i))) {
    return done(m[1] + " " + w.onlyLeft, "pattern", 0.9, "only-left");
  }
  if ((m = text.match(/^(\d+)\s+(items?|products?)$/i))) {
    return done(m[1] + " " + (m[1] === "1" ? w.item : w.items), "pattern", 1, "item-count");
  }
  if ((m = text.match(/^delivery in\s+(\d+)\s*(mins?|minutes?)$/i))) {
    return done(m[1] + " " + w.mins + " " + w.deliveryIn, "pattern", 0.9, "delivery-in");
  }
  if ((m = text.match(/^(\d+)\s*(mins?|minutes?)$/i))) {
    return done(m[1] + " " + (m[1] === "1" ? w.min : w.mins), "pattern", 1, "minutes");
  }
  if ((m = text.match(/^(\d+(?:\.\d+)?)\s*km\s+away$/i))) {
    return done(m[1] + " " + w.kmAway, "pattern", 1, "distance");
  }
  if ((m = text.match(/^free delivery (?:on orders )?above\s*[₹$]?\s*([\d,]+)$/i))) {
    return done(formatRupees(parseAmount(m[1])) + " " + w.freeAbove, "pattern", 0.9, "free-above");
  }
  if ((m = text.match(/^save\s*[₹$]?\s*([\d,]+)$/i))) {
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
  if ((m = text.match(/^(hi|hello|hey|welcome back|welcome|good morning|good afternoon|good evening)[,!]?\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)$/i))) {
    const key = m[1].toLowerCase();
    const greetPhrase = lookupPhrase(m[1]);
    const greet = key === "welcome back" ? w.welcomeBack
      : greetPhrase ? greetPhrase.translations[lang.code] : w.hi;
    return done(greet + ", " + localName(lang, rng, true), "pattern", 0.9, "greeting");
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

  // 4. Person names: titled names, full names, known first names,
  // and initials avatars. Profile headers, sender and receiver lines,
  // delivery partner, doctor and teacher names all land here or in
  // the labelled-value handling above.
  const titled = text.match(/^(dr|mr|mrs|ms|prof)\.?\s+([A-Z][a-zA-Z.'-]*(?:\s+[A-Z][a-zA-Z.'-]*){0,2})$/i);
  if (titled) {
    const title = TITLES[lang.code][titled[1].toLowerCase()];
    return done(title + " " + localName(lang, rng, false), "locale", 0.9, "titled-name");
  }
  if (/^[A-Z]{1,3}$/.test(text) &&
      !["EMI", "OTP", "UPI", "ATM", "PIN", "QR", "ID", "TV", "OK", "GST", "PAN", "KYC", "IFSC"].includes(text)) {
    const latin = pick(rng, lang.latinNames);
    const initials = latin.split(".").map((part) => part[0].toUpperCase()).join("");
    return done(initials.slice(0, Math.max(1, text.length)), "locale", 0.85, "initials");
  }
  const words = text.split(/\s+/);
  if (words.length === 1 && COMMON_FIRST_NAMES.has(words[0].toLowerCase())) {
    return done(localName(lang, rng, true), "locale", 0.85, "first-name");
  }
  if (words.length >= 2 && words.length <= 3 &&
      words.every((x) => /^[A-Z][a-zA-Z.'-]*$/.test(x))) {
    return done(localName(lang, rng, false), "locale", 0.85, "name");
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
  nodes: { id: string; name: string; characters: string }[],
  lang: LanguageData,
  seed: number
): PlannedTranslation[] {
  const rng = mulberry32(seed);
  const usedNames = new Set<string>();
  return nodes
    .filter((n) => n.characters.trim().length > 0)
    .map((n) => {
      let r = translateText(n.characters, lang, rng);
      // Different layers should usually get different people. Re-roll
      // a repeated name a few times; seeded rng keeps it stable.
      let tries = 0;
      while ((r.kind === "name" || r.kind === "titled-name" || r.kind === "labelled-name") &&
             usedNames.has(r.text) && tries < 6) {
        r = translateText(n.characters, lang, rng);
        tries++;
      }
      if (r.kind === "name" || r.kind === "titled-name" || r.kind === "labelled-name") {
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
