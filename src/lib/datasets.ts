export type LanguageCode = "ml" | "hi" | "ta" | "te" | "kn" | "bn" | "mr";

export interface CityEntry {
  city: string;
  state: string;
  pin: string;
}

export interface AddressEntry {
  line: string;
  area: string;
  city: string;
  state: string;
  pin: string;
}

export interface LanguageData {
  code: LanguageCode;
  name: string;
  nativeName: string;
  sampleWord: string;
  labels: Record<LabelKey, string>;
  names: string[];
  latinNames: string[];
  cities: CityEntry[];
  addresses: AddressEntry[];
  sentences: string[];
  longStrings: string[];
}

export type LabelKey =
  | "continue" | "payNow" | "deliveryAddress" | "orderPlaced"
  | "addToCart" | "search" | "home" | "profile" | "offers"
  | "freeDelivery" | "total" | "seeAll" | "welcome" | "checkout";

export const LANGUAGES: LanguageData[] = [
  {
    code: "ml", name: "Malayalam", nativeName: "മലയാളം",
    sampleWord: "സ്വാഗതം",
    labels: {
      continue: "തുടരുക", payNow: "ഇപ്പോൾ പണമടയ്ക്കുക",
      deliveryAddress: "ഡെലിവറി വിലാസം", orderPlaced: "ഓർഡർ ചെയ്തു",
      addToCart: "കാർട്ടിലേക്ക് ചേർക്കുക", search: "തിരയുക", home: "ഹോം",
      profile: "പ്രൊഫൈൽ", offers: "ഓഫറുകൾ", freeDelivery: "സൗജന്യ ഡെലിവറി",
      total: "ആകെ", seeAll: "എല്ലാം കാണുക", welcome: "സ്വാഗതം",
      checkout: "ചെക്ക്ഔട്ട്",
    },
    names: ["അരവിന്ദ് മേനോൻ", "ലക്ഷ്മി നായർ", "മുഹമ്മദ് റാഫി", "അനഘ കൃഷ്ണൻ", "വിഷ്ണു പ്രസാദ്", "മീര ജോസഫ്", "സനീഷ് കുമാർ", "ദിവ്യ മേനോൻ", "അജിത് നായർ", "ശ്രുതി രാജ്", "നിഖിൽ വർമ്മ", "ഫാത്തിമ സലിം", "രാഹുൽ ദേവ്", "കാവ്യ ശങ്കർ"],
    cities: [
      { city: "തിരുവനന്തപുരം", state: "കേരളം", pin: "695001" },
      { city: "കൊച്ചി", state: "കേരളം", pin: "682001" },
      { city: "കോഴിക്കോട്", state: "കേരളം", pin: "673001" },
      { city: "തൃശ്ശൂർ", state: "കേരളം", pin: "680001" },
      { city: "കൊല്ലം", state: "കേരളം", pin: "691001" },
      { city: "പാലക്കാട്", state: "കേരളം", pin: "678001" },
    ],
    latinNames: ["aravind.menon", "lakshmi.nair", "muhammad.rafi", "anagha.krishnan", "vishnu.prasad", "meera.joseph", "saneesh.kumar", "divya.menon", "ajith.nair", "sruthi.raj", "nikhil.varma", "fathima.salim", "rahul.dev"],
    addresses: [
      { line: "വീട്ടുനമ്പർ 14, ഗാന്ധി റോഡ്", area: "പട്ടം", city: "തിരുവനന്തപുരം", state: "കേരളം", pin: "695004" },
      { line: "ഫ്ലാറ്റ് 3B, മറൈൻ ഡ്രൈവ്", area: "എറണാകുളം", city: "കൊച്ചി", state: "കേരളം", pin: "682031" },
      { line: "വീട്ടുനമ്പർ 8, ബീച്ച് റോഡ്", area: "കാലിക്കറ്റ്", city: "കോഴിക്കോട്", state: "കേരളം", pin: "673032" },
    ],
    sentences: [
      "നിങ്ങളുടെ ഓർഡർ നാളെ രാവിലെ എത്തും",
      "ഇന്ന് മാത്രം പ്രത്യേക ഓഫർ ലഭ്യമാണ്",
      "വിലാസം ശരിയാണോ എന്ന് പരിശോധിക്കുക",
    ],
    longStrings: [
      "നിങ്ങൾ തിരഞ്ഞെടുത്ത സാധനങ്ങൾ നാളെ വൈകുന്നേരത്തോടെ നിങ്ങളുടെ വീട്ടിൽ എത്തിക്കുന്നതാണ്, ദയവായി ഫോൺ അടുത്ത് വയ്ക്കുക",
      "ഈ ഓഫർ തിരഞ്ഞെടുത്ത ഉൽപ്പന്നങ്ങൾക്ക് മാത്രം ബാധകമാണ്, മറ്റ് ഓഫറുകളുമായി ചേർക്കാൻ കഴിയില്ല",
    ],
  },
  {
    code: "hi", name: "Hindi", nativeName: "हिन्दी",
    sampleWord: "स्वागत है",
    labels: {
      continue: "जारी रखें", payNow: "अभी भुगतान करें",
      deliveryAddress: "डिलीवरी का पता", orderPlaced: "ऑर्डर हो गया",
      addToCart: "कार्ट में जोड़ें", search: "खोजें", home: "होम",
      profile: "प्रोफ़ाइल", offers: "ऑफ़र", freeDelivery: "मुफ़्त डिलीवरी",
      total: "कुल", seeAll: "सभी देखें", welcome: "स्वागत है",
      checkout: "चेकआउट",
    },
    names: ["आरव शर्मा", "प्रिया वर्मा", "रोहित यादव", "स्नेहा गुप्ता", "अर्जुन सिंह", "काव्या मिश्रा", "विवेक तिवारी", "अंजली यादव", "मनोज कुमार", "रितु सिंह", "संदीप चौहान", "नेहा पांडे", "राहुल मिश्रा", "पूजा कुमारी"],
    cities: [
      { city: "दिल्ली", state: "दिल्ली", pin: "110001" },
      { city: "लखनऊ", state: "उत्तर प्रदेश", pin: "226001" },
      { city: "जयपुर", state: "राजस्थान", pin: "302001" },
      { city: "इंदौर", state: "मध्य प्रदेश", pin: "452001" },
      { city: "पटना", state: "बिहार", pin: "800001" },
      { city: "वाराणसी", state: "उत्तर प्रदेश", pin: "221001" },
    ],
    latinNames: ["aarav.sharma", "priya.verma", "rohit.yadav", "sneha.gupta", "arjun.singh", "kavya.mishra", "vivek.tiwari", "anjali.yadav", "manoj.kumar", "ritu.singh", "sandeep.chauhan", "neha.pandey", "rahul.mishra"],
    addresses: [
      { line: "मकान 42, रोहिणी सेक्टर 7", area: "रोहिणी", city: "दिल्ली", state: "दिल्ली", pin: "110085" },
      { line: "फ्लैट 5, हज़रतगंज", area: "हज़रतगंज", city: "लखनऊ", state: "उत्तर प्रदेश", pin: "226001" },
      { line: "मकान 18, मालवीय नगर", area: "मालवीय नगर", city: "जयपुर", state: "राजस्थान", pin: "302017" },
      { line: "फ्लैट 9, विजय नगर", area: "विजय नगर", city: "इंदौर", state: "मध्य प्रदेश", pin: "452010" },
    ],
    sentences: [
      "आपका ऑर्डर कल सुबह तक पहुँच जाएगा",
      "आज ही के लिए खास ऑफ़र उपलब्ध है",
      "कृपया अपना पता एक बार फिर जाँच लें",
    ],
    longStrings: [
      "आपके द्वारा चुना गया सामान कल शाम तक आपके घर पहुँचा दिया जाएगा, कृपया अपना फ़ोन पास रखें",
      "यह ऑफ़र केवल चुने हुए उत्पादों पर लागू है और किसी अन्य ऑफ़र के साथ नहीं जोड़ा जा सकता",
    ],
  },
  {
    code: "ta", name: "Tamil", nativeName: "தமிழ்",
    sampleWord: "வரவேற்கிறோம்",
    labels: {
      continue: "தொடரவும்", payNow: "இப்போது செலுத்தவும்",
      deliveryAddress: "டெலிவரி முகவரி", orderPlaced: "ஆர்டர் செய்யப்பட்டது",
      addToCart: "கார்டில் சேர்", search: "தேடவும்", home: "முகப்பு",
      profile: "சுயவிவரம்", offers: "சலுகைகள்", freeDelivery: "இலவச டெலிவரி",
      total: "மொத்தம்", seeAll: "அனைத்தையும் காண்க", welcome: "வரவேற்கிறோம்",
      checkout: "செக்அவுட்",
    },
    names: ["அருண் குமார்", "திவ்யா ராஜன்", "கார்த்திக் சுப்பிரமணியன்", "பிரியா நடராஜன்", "விஜய் ஆனந்த்", "மீனா லட்சுமி", "சுரேஷ் முருகன்", "அனிதா தேவி", "ராஜேஷ் கண்ணன்", "கவிதா ராணி", "மணிகண்டன்", "ஸ்ரீதேவி", "அஜித் குமார்", "நித்யா ஸ்ரீ"],
    cities: [
      { city: "சென்னை", state: "தமிழ்நாடு", pin: "600001" },
      { city: "கோயம்புத்தூர்", state: "தமிழ்நாடு", pin: "641001" },
      { city: "மதுரை", state: "தமிழ்நாடு", pin: "625001" },
      { city: "திருச்சி", state: "தமிழ்நாடு", pin: "620001" },
      { city: "சேலம்", state: "தமிழ்நாடு", pin: "636001" },
      { city: "திருநெல்வேலி", state: "தமிழ்நாடு", pin: "627001" },
    ],
    latinNames: ["arun.kumar", "divya.rajan", "karthik.subramani", "priya.natarajan", "vijay.anand", "meena.lakshmi", "suresh.murugan", "anitha.devi", "rajesh.kannan", "kavitha.rani", "manikandan", "sreedevi", "ajith.kumar"],
    addresses: [
      { line: "வீட்டு எண் 12, அண்ணா சாலை", area: "தேனாம்பேட்டை", city: "சென்னை", state: "தமிழ்நாடு", pin: "600018" },
      { line: "பிளாட் 4, கே.கே. நகர்", area: "கே.கே. நகர்", city: "மதுரை", state: "தமிழ்நாடு", pin: "625020" },
      { line: "வீட்டு எண் 7, ஆர்.எஸ். புரம்", area: "ஆர்.எஸ். புரம்", city: "கோயம்புத்தூர்", state: "தமிழ்நாடு", pin: "641002" },
    ],
    sentences: [
      "உங்கள் ஆர்டர் நாளை காலை வந்து சேரும்",
      "இன்று மட்டும் சிறப்பு சலுகை கிடைக்கும்",
      "முகவரி சரியாக உள்ளதா என சரிபார்க்கவும்",
    ],
    longStrings: [
      "நீங்கள் தேர்ந்தெடுத்த பொருட்கள் நாளை மாலைக்குள் உங்கள் வீட்டிற்கு வந்து சேரும், தயவுசெய்து தொலைபேசியை அருகில் வைத்திருங்கள்",
      "இந்த சலுகை தேர்ந்தெடுக்கப்பட்ட பொருட்களுக்கு மட்டுமே பொருந்தும், மற்ற சலுகைகளுடன் சேர்க்க முடியாது",
    ],
  },
  {
    code: "te", name: "Telugu", nativeName: "తెలుగు",
    sampleWord: "స్వాగతం",
    labels: {
      continue: "కొనసాగించండి", payNow: "ఇప్పుడే చెల్లించండి",
      deliveryAddress: "డెలివరీ చిరునామా", orderPlaced: "ఆర్డర్ పూర్తయింది",
      addToCart: "కార్ట్‌కు జోడించండి", search: "వెతకండి", home: "హోమ్",
      profile: "ప్రొఫైల్", offers: "ఆఫర్లు", freeDelivery: "ఉచిత డెలివరీ",
      total: "మొత్తం", seeAll: "అన్నీ చూడండి", welcome: "స్వాగతం",
      checkout: "చెకౌట్",
    },
    names: ["శ్రీనివాస్ రావు", "అనితా రెడ్డి", "వెంకట్ కృష్ణ", "దివ్య శర్మ", "రాజేష్ వర్మ", "కవితా నాయుడు", "కిరణ్ కుమార్", "సౌమ్య రెడ్డి", "నాగరాజు", "ప్రణీత శర్మ", "అరుణ్ వర్మ", "మాధవి లత", "సాయి కృష్ణ", "హరిత నాయుడు"],
    cities: [
      { city: "హైదరాబాద్", state: "తెలంగాణ", pin: "500001" },
      { city: "విజయవాడ", state: "ఆంధ్రప్రదేశ్", pin: "520001" },
      { city: "విశాఖపట్నం", state: "ఆంధ్రప్రదేశ్", pin: "530001" },
      { city: "వరంగల్", state: "తెలంగాణ", pin: "506002" },
      { city: "గుంటూరు", state: "ఆంధ్రప్రదేశ్", pin: "522001" },
      { city: "తిరుపతి", state: "ఆంధ్రప్రదేశ్", pin: "517501" },
    ],
    latinNames: ["srinivas.rao", "anitha.reddy", "venkat.krishna", "divya.sharma", "rajesh.varma", "kavitha.naidu", "kiran.kumar", "sowmya.reddy", "nagaraju", "praneetha.sharma", "arun.varma", "madhavi.latha", "sai.krishna"],
    addresses: [
      { line: "ఇంటి నంబర్ 21, బంజారా హిల్స్", area: "బంజారా హిల్స్", city: "హైదరాబాద్", state: "తెలంగాణ", pin: "500034" },
      { line: "ఫ్లాట్ 6, బెంజ్ సర్కిల్", area: "బెంజ్ సర్కిల్", city: "విజయవాడ", state: "ఆంధ్రప్రదేశ్", pin: "520010" },
      { line: "ఇంటి నంబర్ 3, బీచ్ రోడ్", area: "బీచ్ రోడ్", city: "విశాఖపట్నం", state: "ఆంధ్రప్రదేశ్", pin: "530003" },
    ],
    sentences: [
      "మీ ఆర్డర్ రేపు ఉదయం చేరుతుంది",
      "ఈరోజు మాత్రమే ప్రత్యేక ఆఫర్ ఉంది",
      "చిరునామా సరిగా ఉందో లేదో చూడండి",
    ],
    longStrings: [
      "మీరు ఎంచుకున్న వస్తువులు రేపు సాయంత్రంలోగా మీ ఇంటికి చేరుతాయి, దయచేసి ఫోన్ దగ్గర పెట్టుకోండి",
      "ఈ ఆఫర్ ఎంచుకున్న వస్తువులకు మాత్రమే వర్తిస్తుంది, ఇతర ఆఫర్లతో కలపలేరు",
    ],
  },
  {
    code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ",
    sampleWord: "ಸ್ವಾಗತ",
    labels: {
      continue: "ಮುಂದುವರಿಸಿ", payNow: "ಈಗ ಪಾವತಿಸಿ",
      deliveryAddress: "ವಿತರಣಾ ವಿಳಾಸ", orderPlaced: "ಆರ್ಡರ್ ಮಾಡಲಾಗಿದೆ",
      addToCart: "ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ", search: "ಹುಡುಕಿ", home: "ಮುಖಪುಟ",
      profile: "ಪ್ರೊಫೈಲ್", offers: "ಕೊಡುಗೆಗಳು", freeDelivery: "ಉಚಿತ ವಿತರಣೆ",
      total: "ಒಟ್ಟು", seeAll: "ಎಲ್ಲವನ್ನೂ ನೋಡಿ", welcome: "ಸ್ವಾಗತ",
      checkout: "ಚೆಕ್‌ಔಟ್",
    },
    names: ["ಅನಿಲ್ ಕುಮಾರ್", "ದೀಪಾ ಶೆಟ್ಟಿ", "ರಮೇಶ್ ಗೌಡ", "ಶ್ವೇತಾ ರಾವ್", "ಮಂಜುನಾಥ್ ಹೆಗಡೆ", "ಪೂಜಾ ನಾಯಕ್", "ಪ್ರಕಾಶ್ ಶೆಟ್ಟಿ", "ಅನಿತಾ ರಾವ್", "ಸಂದೀಪ್ ಗೌಡ", "ರಕ್ಷಿತಾ ಹೆಗಡೆ", "ವಿನಯ್ ಕುಮಾರ್", "ಮೇಘನಾ ನಾಯಕ್", "ಅರುಣ್ ಶೆಣೈ", "ದಿವ್ಯಾ ಪ್ರಭು"],
    cities: [
      { city: "ಬೆಂಗಳೂರು", state: "ಕರ್ನಾಟಕ", pin: "560001" },
      { city: "ಮೈಸೂರು", state: "ಕರ್ನಾಟಕ", pin: "570001" },
      { city: "ಮಂಗಳೂರು", state: "ಕರ್ನಾಟಕ", pin: "575001" },
      { city: "ಹುಬ್ಬಳ್ಳಿ", state: "ಕರ್ನಾಟಕ", pin: "580020" },
      { city: "ಬೆಳಗಾವಿ", state: "ಕರ್ನಾಟಕ", pin: "590001" },
      { city: "ದಾವಣಗೆರೆ", state: "ಕರ್ನಾಟಕ", pin: "577001" },
    ],
    latinNames: ["anil.kumar", "deepa.shetty", "ramesh.gowda", "shwetha.rao", "manjunath.hegde", "pooja.nayak", "prakash.shetty", "anitha.rao", "sandeep.gowda", "rakshitha.hegde", "vinay.kumar", "meghana.nayak", "arun.shenoy"],
    addresses: [
      { line: "ಮನೆ ಸಂಖ್ಯೆ 9, ಇಂದಿರಾನಗರ", area: "ಇಂದಿರಾನಗರ", city: "ಬೆಂಗಳೂರು", state: "ಕರ್ನಾಟಕ", pin: "560038" },
      { line: "ಫ್ಲಾಟ್ 2, ಕುವೆಂಪುನಗರ", area: "ಕುವೆಂಪುನಗರ", city: "ಮೈಸೂರು", state: "ಕರ್ನಾಟಕ", pin: "570023" },
      { line: "ಮನೆ ಸಂಖ್ಯೆ 15, ಕದ್ರಿ", area: "ಕದ್ರಿ", city: "ಮಂಗಳೂರು", state: "ಕರ್ನಾಟಕ", pin: "575002" },
    ],
    sentences: [
      "ನಿಮ್ಮ ಆರ್ಡರ್ ನಾಳೆ ಬೆಳಿಗ್ಗೆ ತಲುಪುತ್ತದೆ",
      "ಇಂದು ಮಾತ್ರ ವಿಶೇಷ ಕೊಡುಗೆ ಲಭ್ಯವಿದೆ",
      "ವಿಳಾಸ ಸರಿಯಾಗಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ",
    ],
    longStrings: [
      "ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ ವಸ್ತುಗಳು ನಾಳೆ ಸಂಜೆಯೊಳಗೆ ನಿಮ್ಮ ಮನೆಗೆ ತಲುಪುತ್ತವೆ, ದಯವಿಟ್ಟು ಫೋನ್ ಹತ್ತಿರ ಇಟ್ಟುಕೊಳ್ಳಿ",
      "ಈ ಕೊಡುಗೆ ಆಯ್ಕೆ ಮಾಡಿದ ವಸ್ತುಗಳಿಗೆ ಮಾತ್ರ ಅನ್ವಯಿಸುತ್ತದೆ, ಇತರ ಕೊಡುಗೆಗಳೊಂದಿಗೆ ಸೇರಿಸಲಾಗುವುದಿಲ್ಲ",
    ],
  },
  {
    code: "bn", name: "Bengali", nativeName: "বাংলা",
    sampleWord: "স্বাগতম",
    labels: {
      continue: "চালিয়ে যান", payNow: "এখনই পেমেন্ট করুন",
      deliveryAddress: "ডেলিভারির ঠিকানা", orderPlaced: "অর্ডার হয়ে গেছে",
      addToCart: "কার্টে যোগ করুন", search: "খুঁজুন", home: "হোম",
      profile: "প্রোফাইল", offers: "অফার", freeDelivery: "ফ্রি ডেলিভারি",
      total: "মোট", seeAll: "সব দেখুন", welcome: "স্বাগতম",
      checkout: "চেকআউট",
    },
    names: ["অরিন্দম চ্যাটার্জী", "প্রিয়াঙ্কা দাস", "সৌরভ ব্যানার্জী", "মৌমিতা ঘোষ", "রাহুল সরকার", "অনন্যা মুখার্জী", "দেবাশিস রায়", "সুমনা দত্ত", "অভিজিৎ সেন", "রিয়া চক্রবর্তী", "তন্ময় হালদার", "ইশিতা বসু", "সুব্রত পাল", "নন্দিনী কর"],
    cities: [
      { city: "কলকাতা", state: "পশ্চিমবঙ্গ", pin: "700001" },
      { city: "শিলিগুড়ি", state: "পশ্চিমবঙ্গ", pin: "734001" },
      { city: "দুর্গাপুর", state: "পশ্চিমবঙ্গ", pin: "713201" },
      { city: "হাওড়া", state: "পশ্চিমবঙ্গ", pin: "711101" },
      { city: "আসানসোল", state: "পশ্চিমবঙ্গ", pin: "713301" },
      { city: "খড়গপুর", state: "পশ্চিমবঙ্গ", pin: "721301" },
    ],
    latinNames: ["arindam.chatterjee", "priyanka.das", "sourav.banerjee", "moumita.ghosh", "rahul.sarkar", "ananya.mukherjee", "debashis.roy", "sumana.dutta", "abhijit.sen", "riya.chakraborty", "tanmoy.halder", "ishita.bose", "subrata.pal"],
    addresses: [
      { line: "বাড়ি 23, সল্টলেক সেক্টর 5", area: "সল্টলেক", city: "কলকাতা", state: "পশ্চিমবঙ্গ", pin: "700091" },
      { line: "ফ্ল্যাট 4, জি.টি. রোড", area: "শিবপুর", city: "হাওড়া", state: "পশ্চিমবঙ্গ", pin: "711102" },
      { line: "বাড়ি 11, সেবক রোড", area: "সেবক রোড", city: "শিলিগুড়ি", state: "পশ্চিমবঙ্গ", pin: "734001" },
    ],
    sentences: [
      "আপনার অর্ডার আগামীকাল সকালে পৌঁছবে",
      "শুধু আজকের জন্য বিশেষ অফার আছে",
      "ঠিকানাটি ঠিক আছে কিনা দেখে নিন",
    ],
    longStrings: [
      "আপনার বেছে নেওয়া জিনিসপত্র আগামীকাল সন্ধ্যার মধ্যে আপনার বাড়িতে পৌঁছে যাবে, অনুগ্রহ করে ফোনটি কাছে রাখুন",
      "এই অফারটি শুধুমাত্র বেছে নেওয়া পণ্যের ক্ষেত্রে প্রযোজ্য, অন্য অফারের সঙ্গে মেশানো যাবে না",
    ],
  },
  {
    code: "mr", name: "Marathi", nativeName: "मराठी",
    sampleWord: "स्वागत आहे",
    labels: {
      continue: "सुरू ठेवा", payNow: "आत्ताच पैसे भरा",
      deliveryAddress: "डिलिव्हरीचा पत्ता", orderPlaced: "ऑर्डर झाली",
      addToCart: "कार्टमध्ये टाका", search: "शोधा", home: "होम",
      profile: "प्रोफाइल", offers: "ऑफर", freeDelivery: "मोफत डिलिव्हरी",
      total: "एकूण", seeAll: "सर्व पहा", welcome: "स्वागत आहे",
      checkout: "चेकआउट",
    },
    names: ["स्नेहा पाटील", "रोहन देशपांडे", "प्राजक्ता जाधव", "अमित शिंदे", "वैभव कुलकर्णी", "ऋतुजा मोरे", "सचिन जाधव", "प्रियंका शिंदे", "निखिल पवार", "स्नेहल देशमुख", "रोहित कदम", "पूजा गायकवाड", "अक्षय भोसले", "मयुरी चव्हाण"],
    cities: [
      { city: "पुणे", state: "महाराष्ट्र", pin: "411001" },
      { city: "मुंबई", state: "महाराष्ट्र", pin: "400001" },
      { city: "नाशिक", state: "महाराष्ट्र", pin: "422001" },
      { city: "नागपूर", state: "महाराष्ट्र", pin: "440001" },
      { city: "कोल्हापूर", state: "महाराष्ट्र", pin: "416001" },
      { city: "छत्रपती संभाजीनगर", state: "महाराष्ट्र", pin: "431001" },
    ],
    latinNames: ["sneha.patil", "rohan.deshpande", "prajakta.jadhav", "amit.shinde", "vaibhav.kulkarni", "rutuja.more", "sachin.jadhav", "priyanka.shinde", "nikhil.pawar", "snehal.deshmukh", "rohit.kadam", "pooja.gaikwad", "akshay.bhosale"],
    addresses: [
      { line: "घर क्रमांक 6, कोथरूड", area: "कोथरूड", city: "पुणे", state: "महाराष्ट्र", pin: "411038" },
      { line: "फ्लॅट 12, अंधेरी पश्चिम", area: "अंधेरी", city: "मुंबई", state: "महाराष्ट्र", pin: "400053" },
      { line: "घर क्रमांक 4, धरमपेठ", area: "धरमपेठ", city: "नागपूर", state: "महाराष्ट्र", pin: "440010" },
    ],
    sentences: [
      "तुमची ऑर्डर उद्या सकाळी पोहोचेल",
      "फक्त आजच्यासाठी खास ऑफर आहे",
      "पत्ता बरोबर आहे का ते तपासा",
    ],
    longStrings: [
      "तुम्ही निवडलेल्या वस्तू उद्या संध्याकाळपर्यंत तुमच्या घरी पोहोचतील, कृपया फोन जवळ ठेवा",
      "ही ऑफर फक्त निवडलेल्या वस्तूंवर लागू आहे, इतर ऑफरसोबत एकत्र करता येणार नाही",
    ],
  },
];

// Real localities per city, in native script, with PINs from the
// correct range for that city. Tuple: [area, pin]. City order matches
// each language's cities array. Streets are picked from a per language
// pool of realistic street names, house and flat numbers are seeded.
export const CITY_LOCALITIES: Record<LanguageCode, [string, string][][]> = {
  ml: [
    [["പട്ടം", "695004"], ["കഴക്കൂട്ടം", "695582"], ["കവടിയാർ", "695003"]],
    [["കാക്കനാട്", "682030"], ["ഇടപ്പള്ളി", "682024"], ["ഫോർട്ട് കൊച്ചി", "682001"]],
    [["നടക്കാവ്", "673011"], ["ഫറോക്ക്", "673631"], ["മാവൂർ റോഡ്", "673001"]],
    [["പുങ്കുന്നം", "680002"], ["അയ്യന്തോൾ", "680003"], ["ഒല്ലൂർ", "680306"]],
    [["കടപ്പാക്കട", "691008"], ["ചിന്നക്കട", "691001"], ["ആശ്രാമം", "691002"]],
    [["ഒലവക്കോട്", "678002"], ["കുന്നത്തൂർമേട്", "678013"], ["പിരായിരി", "678019"]],
  ],
  hi: [
    [["रोहिणी", "110085"], ["साकेत", "110017"], ["करोल बाग", "110005"]],
    [["हज़रतगंज", "226001"], ["गोमती नगर", "226010"], ["अलीगंज", "226024"]],
    [["मालवीय नगर", "302017"], ["वैशाली नगर", "302021"], ["सी स्कीम", "302001"]],
    [["विजय नगर", "452010"], ["राजवाड़ा", "452002"], ["पलासिया", "452001"]],
    [["बोरिंग रोड", "800001"], ["कंकड़बाग", "800020"], ["बेली रोड", "800014"]],
    [["लंका", "221005"], ["सिगरा", "221010"], ["छावनी", "221002"]],
  ],
  ta: [
    [["அண்ணா நகர்", "600040"], ["வேளச்சேரி", "600042"], ["தி. நகர்", "600017"]],
    [["ஆர்.எஸ். புரம்", "641002"], ["பீளமேடு", "641004"], ["சாய்பாபா காலனி", "641011"]],
    [["கே.கே. நகர்", "625020"], ["தல்லாகுளம்", "625002"], ["சிம்மக்கல்", "625001"]],
    [["தில்லை நகர்", "620018"], ["கண்டோன்மென்ட்", "620001"], ["ஸ்ரீரங்கம்", "620006"]],
    [["ஃபேர்லாண்ட்ஸ்", "636016"], ["அழகாபுரம்", "636004"], ["ஹஸ்தம்பட்டி", "636007"]],
    [["பாளையங்கோட்டை", "627002"], ["மேலப்பாளையம்", "627005"], ["சந்திப்பு", "627001"]],
  ],
  te: [
    [["బంజారా హిల్స్", "500034"], ["మాదాపూర్", "500081"], ["సికింద్రాబాద్", "500003"]],
    [["బెంజ్ సర్కిల్", "520010"], ["గవర్నర్‌పేట", "520002"], ["మొఘల్‌రాజపురం", "520010"]],
    [["బీచ్ రోడ్", "530003"], ["ఎంవీపీ కాలనీ", "530017"], ["గాజువాక", "530026"]],
    [["హనుమకొండ", "506001"], ["కాజీపేట", "506003"], ["నక్కలగుట్ట", "506001"]],
    [["బ్రాడీపేట", "522002"], ["అరండల్‌పేట", "522002"], ["లక్ష్మీపురం", "522007"]],
    [["కేటీ రోడ్", "517501"], ["బాలాజీ కాలనీ", "517502"], ["అలిపిరి", "517501"]],
  ],
  kn: [
    [["ಇಂದಿರಾನಗರ", "560038"], ["ಕೋರಮಂಗಲ", "560095"], ["ವೈಟ್‌ಫೀಲ್ಡ್", "560066"]],
    [["ಕುವೆಂಪುನಗರ", "570023"], ["ವಿಜಯನಗರ", "570017"], ["ಗೋಕುಲಂ", "570002"]],
    [["ಕದ್ರಿ", "575002"], ["ಬೆಜೈ", "575004"], ["ಹಂಪನಕಟ್ಟೆ", "575001"]],
    [["ವಿದ್ಯಾನಗರ", "580031"], ["ದೇಶಪಾಂಡೆ ನಗರ", "580029"], ["ಗೋಕುಲ್ ರಸ್ತೆ", "580030"]],
    [["ತಿಲಕವಾಡಿ", "590006"], ["ಕ್ಯಾಂಪ್", "590001"], ["ಶಹಾಪುರ", "590003"]],
    [["ಎಂಸಿಸಿ ಬಿ ಬ್ಲಾಕ್", "577004"], ["ಪಿಜೆ ಎಕ್ಸ್‌ಟೆನ್ಷನ್", "577002"], ["ವಿದ್ಯಾನಗರ", "577005"]],
  ],
  bn: [
    [["সল্টলেক", "700091"], ["পার্ক স্ট্রিট", "700016"], ["নিউ টাউন", "700156"]],
    [["সেবক রোড", "734001"], ["হাকিমপাড়া", "734001"], ["প্রধান নগর", "734003"]],
    [["সিটি সেন্টার", "713216"], ["বেনাচিতি", "713213"], ["বিধাননগর", "713212"]],
    [["শিবপুর", "711102"], ["বালি", "711201"], ["কদমতলা", "711101"]],
    [["বার্নপুর", "713325"], ["ঊষাগ্রাম", "713303"], ["কোর্ট মোড়", "713304"]],
    [["আইআইটি ক্যাম্পাস", "721302"], ["খরিদা", "721301"], ["ইন্দা", "721305"]],
  ],
  mr: [
    [["कोरेगाव पार्क", "411001"], ["हिंजवडी", "411057"], ["बाणेर", "411045"]],
    [["अंधेरी पश्चिम", "400053"], ["वांद्रे पश्चिम", "400050"], ["पवई", "400076"]],
    [["कॉलेज रोड", "422005"], ["गंगापूर रोड", "422013"], ["नाशिक रोड", "422101"]],
    [["धरमपेठ", "440010"], ["सिव्हिल लाइन्स", "440001"], ["मनीष नगर", "440015"]],
    [["राजारामपुरी", "416008"], ["ताराबाई पार्क", "416003"], ["शाहूपुरी", "416001"]],
    [["सिडको", "431003"], ["उस्मानपुरा", "431005"], ["औरंगपुरा", "431001"]],
  ],
};

const STREET_POOL: Record<LanguageCode, string[]> = {
  ml: ["എം.ജി. റോഡ്", "അമ്പലം റോഡ്", "സ്റ്റേഷൻ റോഡ്", "ബീച്ച് റോഡ്", "മാർക്കറ്റ് റോഡ്", "ഗാന്ധി റോഡ്"],
  hi: ["एम.जी. रोड", "मंदिर मार्ग", "स्टेशन रोड", "बाज़ार रोड", "गांधी मार्ग", "मुख्य मार्ग"],
  ta: ["எம்.ஜி. சாலை", "கோவில் தெரு", "நிலைய சாலை", "சந்தை தெரு", "காந்தி சாலை", "முக்கிய சாலை"],
  te: ["ఎంజీ రోడ్", "గుడి వీధి", "స్టేషన్ రోడ్", "మార్కెట్ రోడ్", "గాంధీ రోడ్", "ప్రధాన రోడ్"],
  kn: ["ಎಂ.ಜಿ. ರಸ್ತೆ", "ದೇವಸ್ಥಾನ ರಸ್ತೆ", "ನಿಲ್ದಾಣ ರಸ್ತೆ", "ಮಾರುಕಟ್ಟೆ ರಸ್ತೆ", "ಗಾಂಧಿ ರಸ್ತೆ", "ಮುಖ್ಯ ರಸ್ತೆ"],
  bn: ["এম.জি. রোড", "মন্দির রোড", "স্টেশন রোড", "বাজার রোড", "গান্ধী রোড", "প্রধান রোড"],
  mr: ["एम.जी. रोड", "मंदिर रस्ता", "स्टेशन रोड", "बाजार रस्ता", "गांधी रोड", "मुख्य रस्ता"],
};

const HOUSE_WORDS: Record<LanguageCode, { house: string; flat: string }> = {
  ml: { house: "വീട്ടുനമ്പർ", flat: "ഫ്ലാറ്റ്" },
  hi: { house: "मकान", flat: "फ्लैट" },
  ta: { house: "வீட்டு எண்", flat: "பிளாட்" },
  te: { house: "ఇంటి నంబర్", flat: "ఫ్లాట్" },
  kn: { house: "ಮನೆ ಸಂಖ್ಯೆ", flat: "ಫ್ಲಾಟ್" },
  bn: { house: "বাড়ি", flat: "ফ্ল্যাট" },
  mr: { house: "घर क्रमांक", flat: "फ्लॅट" },
};

// Builds a proper local address: seeded house or flat number, local
// street style, real locality for the chosen city, city, state and a
// PIN from that locality's range. Deterministic for a given rng.
export function generateLocalAddress(
  lang: LanguageData,
  rng: () => number
): AddressEntry {
  const cityIdx = Math.floor(rng() * lang.cities.length) % lang.cities.length;
  const city = lang.cities[cityIdx];
  const localities = CITY_LOCALITIES[lang.code][cityIdx];
  const [area, pin] = localities[Math.floor(rng() * localities.length) % localities.length];
  const streets = STREET_POOL[lang.code];
  const street = streets[Math.floor(rng() * streets.length) % streets.length];
  const words = HOUSE_WORDS[lang.code];
  const isFlat = rng() < 0.45;
  const num = 1 + Math.floor(rng() * 60);
  const flatSuffix = "ABCD"[Math.floor(rng() * 4)];
  const line = isFlat
    ? words.flat + " " + num + flatSuffix + ", " + street
    : words.house + " " + num + ", " + street;
  return { line, area, city: city.city, state: city.state, pin };
}

export function formatAddress(a: AddressEntry, withCityState: boolean, withPin: boolean): string {
  let out = a.line + ", " + a.area;
  if (withCityState) out += ", " + a.city + ", " + a.state;
  if (withPin) out += " " + a.pin;
  return out;
}

export function getLanguage(code: LanguageCode): LanguageData {
  const found = LANGUAGES.find((l) => l.code === code);
  if (!found) throw new Error("Unknown language: " + code);
  return found;
}
