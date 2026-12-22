// Shared person-name and avatar-initials detection helpers.
// Conservative by design: headings, courses, subjects, schools, products,
// brands and UI labels must NOT be mistaken for person names.

export const COMMON_FIRST_NAMES = new Set([
  // Indian first names
  "aarav", "aditya", "ajay", "ajith", "akash", "akhil", "akshay", "amit", "ananya",
  "anagha", "anil", "anita", "anitha", "anjali", "ankit", "aravind", "arindam", "arjun",
  "arun", "asha", "ashok", "ashwin", "deepa", "deepak", "dev", "divya", "fathima",
  "gaurav", "geetha", "gopal", "hari", "harish", "isha", "ishaan", "jaya", "jithin",
  "jyoti", "kabir", "karthik", "kavitha", "kavya", "kiran", "krishna", "lakshmi",
  "madhav", "mahesh", "manish", "manoj", "maya", "meera", "mohan", "muhammad", "naina", "naveen",
  "neha", "nikhil", "nisha", "nitin", "pallavi", "pankaj", "pooja", "prakash", "prashanth",
  "priya", "priyanka", "rahul", "raj", "rajesh", "rakesh", "ram", "ramesh", "ravi",
  "rekha", "ritu", "rohan", "rohit", "sachin", "sandeep", "saneesh", "sanjay", "santosh",
  "saranya", "sarath", "seema", "shankar", "shilpa", "shruti", "shweta",
  "sneha", "snehal", "sourav", "sreejith", "sruthi", "subham", "sudha", "suman", "sunil",
  "suresh", "swati", "tanvi", "tara", "vaibhav", "varun", "vijay", "vikram", "vinod",
  "vishnu", "vivek", "yash", "anika",
  // Common placeholder Western first names
  "alex", "alice", "amy", "andrew", "anna", "ben", "bob", "chris", "claire", "daniel",
  "david", "elena", "emily", "emma", "eric", "george", "hannah", "jack", "jacob", "james",
  "jane", "jennifer", "jessica", "john", "joseph", "julia", "kate", "kevin", "laura",
  "lisa", "lucas", "maria", "mark", "mary", "matthew", "michael", "natalie", "nathan",
  "olivia", "paul", "peter", "rachel", "robert", "ryan", "sam", "sarah", "sophia",
  "steve", "susan", "thomas", "tom", "william",
]);

export const COMMON_LAST_NAMES = new Set([
  // Indian surnames
  "agarwal", "agrawal", "ahmed", "ali", "anand", "bajaj", "banerjee", "bansal", "bhat",
  "bhatia", "bhattacharya", "bose", "chakraborty", "chatterjee", "chaudhary", "chauhan",
  "chopra", "das", "desai", "deshmukh", "dev", "dixit", "dutta", "garg", "ghosh",
  "goel", "goswami", "gowda", "gupta", "hegde", "iyer", "iyengar", "jain", "jha",
  "joseph", "joshi", "kapoor", "kaur", "khan", "khanna", "kulkarni", "kumar", "kumari",
  "kurian", "malhotra", "menon", "mehta", "mishra", "mitra", "mohammed", "mukherjee",
  "murthy", "naidu", "nair", "narayanan", "pandey", "patel", "pathak", "patil", "pillai",
  "prajapati", "prasad", "raj", "rajan", "raju", "raman", "rao", "rathore", "rawat",
  "reddy", "roy", "saha", "salim", "sarkar", "saxena", "sen", "seth", "shah", "shankar",
  "sharma", "sheikh", "shetty", "singh", "sinha", "srivastava", "subramanian", "thomas",
  "tiwari", "tripathi", "varma", "verma", "yadav",
  // Common placeholder Western surnames
  "adams", "allen", "anderson", "baker", "brown", "clark", "davis", "doe", "evans",
  "garcia", "green", "hall", "harris", "hill", "jackson", "johnson", "jones", "king",
  "lee", "lewis", "martin", "miller", "moore", "nelson", "parker", "roberts", "robinson",
  "scott", "smith", "taylor", "thompson", "walker", "white", "williams", "wilson",
  "wright", "young",
]);

// Words that signal a UI label, course, subject, school, product, brand or heading — NOT a person name.
export const NON_NAME_WORDS = new Set([
  // General UI / commerce / app
  "about", "account", "action", "actions", "active", "add", "address", "addresses",
  "alert", "alerts", "all", "amount", "app", "apply", "arrival", "arrivals", "arriving",
  "auto", "available", "back", "bag", "balance", "bank", "banking", "banner", "basic",
  "best", "bill", "billing", "biryani", "book", "booking", "books", "brand", "bread",
  "breakfast", "browse", "burger", "bus", "butter", "buy", "cab", "cafe", "cake", "call",
  "cancel", "cancelled", "card", "cards", "care", "cart", "cash", "cashback",
  "categories", "category", "center", "centre", "change", "charge", "charges", "chat",
  "check", "checkout", "cheese", "chicken", "choose", "city", "claim", "clear", "close",
  "club", "code", "coffee", "coin", "coins", "cold", "collection", "collections", "combo",
  "coming", "common", "community", "company", "compare", "complete", "confirm",
  "confirmed", "connect", "contact", "continue", "copy", "coupon", "coupons", "create",
  "credit", "credits", "curry", "custom", "customer", "daily", "dark", "dashboard",
  "data", "date", "day", "days", "deal", "deals", "debit", "default", "delete",
  "delivered", "delivery", "deposit", "description", "detail", "details", "dinner",
  "discount", "dish", "dishes", "doctor", "done", "download", "drink", "drinks", "edit",
  "email", "empty", "enable", "enter", "error", "essential", "essentials", "estimated",
  "evening", "event", "events", "exclusive", "exit", "expires", "expiry", "explore",
  "express", "extra", "failed", "fast", "favorite", "favorites", "favourite",
  "favourites", "feature", "featured", "features", "fee", "feedback", "fees", "filter",
  "filters", "find", "first", "flash", "flight", "flights", "food", "foods", "forgot",
  "form", "forum", "free", "fresh", "friday", "fruit", "fruits", "full", "fund", "funds",
  "gallery", "get", "gift", "gifts", "global", "gold", "good", "google", "grand",
  "grocery", "groceries", "group", "groups", "guide", "help", "history", "home", "hot",
  "hotel", "hotels", "hour", "hours", "how", "hub", "ice", "inbox", "indian", "info",
  "information", "insights", "instant", "insurance", "interest", "international",
  "invalid", "invite", "invoice", "item", "items", "join", "juice", "kitchen", "label",
  "language", "languages", "last", "latest", "learn", "left", "less", "light", "like",
  "liked", "limit", "link", "list", "live", "loan", "loans", "local", "location", "log",
  "login", "logout", "low", "lunch", "main", "make", "manage", "manual", "map", "market",
  "masala", "max", "meal", "meals", "member", "members", "membership", "menu", "message",
  "messages", "method", "methods", "milk", "min", "mini", "mobile", "mode", "money",
  "month", "monthly", "more", "morning", "most", "movie", "movies", "music", "my", "name",
  "national", "near", "nearby", "net", "network", "new", "news", "next", "night", "note",
  "notes", "notice", "notification", "notifications", "now", "number", "offer", "offers",
  "office", "offline", "ok", "old", "one", "online", "only", "open", "option", "options",
  "order", "ordered", "orders", "org", "organization", "organisation", "organic",
  "other", "our", "out", "overview", "pack", "package", "page", "paneer", "pass",
  "password", "pay", "payable", "payment", "payments", "pending", "per", "personal",
  "phone", "photo", "photos", "pick", "picks", "pickup", "pin", "pizza", "place", "plan",
  "plans", "platform", "platinum", "play", "please", "plus", "point", "points", "policy",
  "popular", "portal", "post", "power", "premium", "price", "prices", "primary", "prime",
  "privacy", "private", "pro", "proceed", "product", "products", "profile", "progress",
  "project", "projects", "promo", "public", "purchase", "quick", "rate", "rating",
  "ratings", "read", "ready", "receipt", "recent", "recently", "recharge", "recommended",
  "redeem", "refer", "referral", "refund", "region", "register", "regular", "remove",
  "reorder", "repeat", "report", "reports", "request", "resend", "reset", "resource",
  "resources", "restaurant", "restaurants", "result", "results", "retry", "return",
  "returns", "review", "reviews", "reward", "rewards", "ride", "rides", "room", "rooms",
  "route", "safe", "safety", "sale", "sales", "save", "saved", "saving", "savings",
  "scan", "schedule", "search", "season", "secondary", "secure", "security", "see",
  "select", "selected", "sell", "seller", "sellers", "send", "service", "services",
  "session", "sessions", "set", "setting", "settings", "share", "shipping", "shop",
  "shopping", "show", "sign", "signin", "signout", "signup", "silver", "similar",
  "simple", "size", "skip", "slot", "slots", "smart", "snack", "snacks", "social",
  "sold", "soon", "sort", "source", "space", "special", "spicy", "standard", "star",
  "stars", "start", "starter", "starting", "state", "statement", "status", "step",
  "stock", "store", "stores", "stream", "studio", "style", "submit", "subscribe",
  "subscription", "subtotal", "success", "suite", "summary", "super", "support", "sweet",
  "system", "tab", "table", "tag", "tags", "take", "task", "tasks", "tax", "taxes", "tea",
  "team", "terms", "test", "tests", "text", "thank", "thanks", "theme", "ticket",
  "tickets", "time", "tip", "title", "today", "tomorrow", "top", "total", "track",
  "tracking", "train", "trains", "transaction", "transactions", "transfer", "travel",
  "trending", "trip", "trips", "try", "type", "upcoming", "update", "updates", "upload",
  "use", "used", "user", "valid", "value", "veg", "vegan", "vegetable", "vegetables",
  "verified", "verify", "version", "video", "videos", "view", "viewed", "voucher",
  "wallet", "watch", "water", "week", "weekly", "welcome", "wishlist", "withdraw",
  "with", "work", "year", "yearly", "yes", "yesterday", "your",
  // Education / courses / schools / subjects / skills
  "academy", "accounting", "activity", "activities", "advanced", "affairs", "algebra",
  "alumni", "analytics", "android", "aptitude", "architecture", "art", "arts",
  "assignment", "assignments", "attendance", "basics", "batch", "batches", "beginner",
  "bengali", "biology", "board", "bootcamp", "business", "calculus", "campus", "cat",
  "cbse", "central", "certificate", "certificates", "certification", "chapter",
  "chapters", "chemistry", "childhood", "civics", "class", "classes", "classroom",
  "cloud", "coaching", "coding", "cohort", "college", "commerce", "communication",
  "computer", "computing", "convent", "course", "courses", "crash", "curriculum",
  "cyber", "dance", "degree", "department", "dept", "design", "development", "digital",
  "diploma", "division", "drama", "early", "economics", "education", "engineering",
  "english", "environmental", "exam", "exams", "faculty", "finance", "fitness",
  "foundation", "fundamentals", "gate", "general", "geography", "geometry", "grade",
  "grades", "grammar", "graphics", "guardian", "higher", "hindi", "homework", "icse",
  "ielts", "institute", "institution", "intensive", "intermediate", "intro",
  "introduction", "ios", "java", "javascript", "jee", "junior", "kannada", "lab",
  "labs", "law", "leaderboard", "leadership", "learner", "learners", "lecture",
  "lectures", "lesson", "lessons", "library", "listening", "literature", "logical",
  "malayalam", "management", "marathi", "marketing", "marks", "mastery", "math",
  "maths", "mathematics", "matric", "medicine", "mentor", "mentors", "module",
  "modules", "moral", "ncert", "neet", "networking", "parent", "parents", "pedagogy",
  "performance", "physical", "physics", "prep", "preparation", "primary", "principal",
  "professor", "program", "programme", "programming", "psychology", "python",
  "quantitative", "quiz", "quizzes", "rank", "react", "reading", "reasoning",
  "robotics", "sanskrit", "scholarship", "school", "schools", "science", "sciences",
  "score", "scores", "secondary", "section", "semester", "seminar", "senior", "skill",
  "skills", "sociology", "soft", "speaking", "sports", "statistics", "streak",
  "student", "students", "studies", "study", "subject", "subjects", "syllabus",
  "tamil", "teacher", "teachers", "teaching", "technology", "telugu", "term",
  "timetable", "toefl", "topic", "topics", "training", "tuition", "tutor", "tutors",
  "typescript", "ui", "unit", "units", "university", "upsc", "ux", "verbal",
  "vidyalaya", "web", "webinar", "workshop", "workshops", "writing", "yoga",
]);

export const NON_INITIAL_TOKENS = new Set([
  "EMI", "OTP", "UPI", "ATM", "PIN", "QR", "ID", "TV", "OK", "GST", "PAN", "KYC", "IFSC",
  "ETA", "COD", "FAQ", "PDF", "SMS", "GPS", "URL", "VIP", "NEW", "HOT", "PRO", "MAX",
  "MIN", "QTY", "MRP", "TAX", "VAT", "OFF", "BUY", "PAY", "ADD", "ALL", "NOW", "TOP",
  "YES", "NO", "MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN", "JAN", "FEB", "MAR",
  "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC", "AM", "PM", "HR",
  "HRS", "KM", "KG", "GM", "ML", "GB", "MB", "KB", "HD", "FHD", "UHD", "SIM", "NFC",
  "USB", "LED", "LCD", "AC", "DC", "CVV", "EXP", "DOB", "INR", "USD", "EUR", "GBP",
  "CEO", "CTO", "CFO", "USA", "IND", "UAE", "UK", "TN", "KL", "KA", "MH", "DL", "AP",
  "TS", "WB", "UP", "MP", "RJ", "GJ", "PB", "BR", "OR", "AS", "CG", "JH", "HP", "GA",
  "XS", "S", "M", "L", "XL", "XXL", "VEG", "N", "E", "W", "II", "III", "IV", "V",
  "X", "A", "B", "C", "D", "F", "GO", "ON", "IN", "TO", "OF", "AT", "BY", "UP",
  "SET", "GET", "RUN", "TRY", "SEE", "LOG", "APP", "WEB", "IOS", "API", "TOS",
  "SIP", "FD", "RD", "NAV", "ROI", "APR", "TDS", "NOC", "IMEI", "PNR", "ETD", "SOS",
  "DND", "POD", "AI", "ML", "UI", "UX", "CS", "IT", "BA", "MA", "BSC", "MSC", "MBA",
  "BBA", "BCA", "MCA", "BTECH", "MTECH", "PHD", "PG", "UG", "JEE", "NEET", "CAT",
  "GATE", "UPSC", "CBSE", "ICSE", "GPA", "CGPA",
]);

// IMPORTANT: Do NOT match bare "name" — layers like "Course Name",
// "School Name", "Subject Name", "Batch Name" are NOT person names.
const PERSON_LAYER_RE = /\b(full[\s_-]?name|first[\s_-]?name|last[\s_-]?name|middle[\s_-]?name|user[\s_-]?name|profile[\s_-]?name|person[\s_-]?name|display[\s_-]?name|author(?:[\s_-]?name)?|sender(?:[\s_-]?name)?|receiver(?:[\s_-]?name)?|recipient(?:[\s_-]?name)?|driver(?:[\s_-]?name)?|rider(?:[\s_-]?name)?|partner(?:[\s_-]?name)?|doctor(?:[\s_-]?name)?|teacher(?:[\s_-]?name)?|instructor(?:[\s_-]?name)?|tutor(?:[\s_-]?name)?|mentor(?:[\s_-]?name)?|faculty(?:[\s_-]?name)?|professor(?:[\s_-]?name)?|student(?:[\s_-]?name)?|learner(?:[\s_-]?name)?|parent(?:[\s_-]?name)?|guardian(?:[\s_-]?name)?|patient(?:[\s_-]?name)?|customer(?:[\s_-]?name)?|member(?:[\s_-]?name)?|contact(?:[\s_-]?name)?|owner(?:[\s_-]?name)?|host(?:[\s_-]?name)?|agent(?:[\s_-]?name)?|assignee|assigned|buyer(?:[\s_-]?name)?|seller(?:[\s_-]?name)?|reviewer(?:[\s_-]?name)?|commenter(?:[\s_-]?name)?|candidate(?:[\s_-]?name)?|applicant(?:[\s_-]?name)?|employee(?:[\s_-]?name)?|staff(?:[\s_-]?name)?|greeting)\b/i;

const NON_NAME_LAYER_RE = /\b(course|class|subject|topic|module|lesson|chapter|unit|batch|cohort|school|college|university|institute|institution|academy|campus|department|dept|program|programme|curriculum|syllabus|workshop|bootcamp|seminar|webinar|lecture|tutorial|exam|test|quiz|assignment|homework|grade|score|result|certificate|certification|degree|diploma|skill|skills|project|task|event|session|meeting|calendar|schedule|activity|announcement|notice|resource|material|document|doc|file|folder|pdf|video|audio|podcast|article|blog|post|book|library|channel|group|community|club|team|org|organization|organisation|company|business|agency|vendor|branch|office|room|hall|building|floor|address|street|road|area|locality|district|state|country|city|town|village|place|location|venue|pin|pincode|zip|hospital|clinic|pharmacy|hotel|flight|train|bus|route|station|airport|theater|theatre|cinema|movie|show|song|album|playlist|brand|product|item|sku|service|feature|plan|tier|package|offer|coupon|deal|promo|scheme|policy|award|badge|tag|chip|label|title|heading|header|subheader|subheading|subtitle|caption|description|desc|summary|body|content|note|notes|comment|bio|btn|button|cta|link|tab|nav|menu|card[\s_-]?type|bank|category|categories|section|frame|screen|page|app|dish|food|store|shop|restaurant|price|cost|fee|amount|status|role|designation|language|field|input|placeholder|helper|error|warning|toast|banner|hero|footer|counter|stat|metric|kpi|report|date|time|duration|count|rating|review)\b/i;

const AVATAR_LAYER_RE = /\b(avatar|initial|initials|monogram|dp|profile[\s_-]?(pic|img|badge|circle))\b/i;

const PERSON_CONTEXT_RE = /\b(profile|user[\s_-]?info|personal[\s_-]?info|account[\s_-]?info|contact[\s_-]?info|member[\s_-]?info|teacher[\s_-]?info|student[\s_-]?info|profile[\s_-]?card|profile[\s_-]?header|author|bio|info)\b/i;

export function isInPersonContext(ancestorPath?: string): boolean {
  if (!ancestorPath) return false;
  return PERSON_CONTEXT_RE.test(ancestorPath);
}

export function isPersonNameLayer(layerName?: string): boolean {
  if (!layerName) return false;
  if (NON_NAME_LAYER_RE.test(layerName)) return false;
  return PERSON_LAYER_RE.test(layerName);
}

export function isNonNameLayer(layerName?: string): boolean {
  if (!layerName) return false;
  return NON_NAME_LAYER_RE.test(layerName);
}

export function isAvatarLayerName(layerName?: string): boolean {
  if (!layerName) return false;
  return AVATAR_LAYER_RE.test(layerName);
}

export function isLikelyAvatarInitials(text: string, layerName?: string, ancestorPath?: string): boolean {
  if (!/^[A-Z]{1,3}$/.test(text)) return false;
  if (NON_INITIAL_TOKENS.has(text)) return false;
  return isAvatarLayerName(layerName) || isAvatarLayerName(ancestorPath);
}

const NON_NAME_SUFFIX_RE = /(ed|ing|tion|sion|ment|ity|ness|ship|able|ible|ous|ful|less|ive|ies|ers|ors|ize|ise|ify|ics|ology)$/i;

export function hasNonNameSuffix(word: string): boolean {
  if (word.length < 5) return false;
  return NON_NAME_SUFFIX_RE.test(word);
}

export function looksLikeFirstName(text: string, layerName?: string, ancestorPath?: string): boolean {
  const trimmed = text.trim();
  if (trimmed.includes(" ")) return false;
  if (!/^[A-Z][a-zA-Z'-]{1,}$/.test(trimmed)) return false;
  if (isNonNameLayer(layerName)) return false;
  const lower = trimmed.toLowerCase();
  if (NON_NAME_WORDS.has(lower)) return false;
  if (hasNonNameSuffix(lower) && !COMMON_FIRST_NAMES.has(lower)) return false;
  return (
    COMMON_FIRST_NAMES.has(lower) ||
    isPersonNameLayer(layerName) ||
    (isInPersonContext(ancestorPath) && COMMON_FIRST_NAMES.has(lower))
  );
}

export function looksLikeFullName(text: string, layerName?: string, ancestorPath?: string): boolean {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/);
  if (words.length < 2 || words.length > 3) return false;
  if (!words.every((w) => /^[A-Z][a-zA-Z.'-]*$/.test(w))) return false;
  if (isNonNameLayer(layerName)) return false;

  const lowerWords = words.map((w) => w.toLowerCase().replace(/\.$/, ""));
  // Never turn text containing course/subject/UI/product words or
  // participle/noun suffixes (e.g. "Recommended ...", "Featured ...",
  // "Upcoming ...", "Learning ...") into a person name — even inside Profile/Info.
  if (lowerWords.some((w) => NON_NAME_WORDS.has(w))) return false;
  if (lowerWords.some((w) => hasNonNameSuffix(w) && !COMMON_FIRST_NAMES.has(w) && !COMMON_LAST_NAMES.has(w))) {
    return false;
  }

  if (isPersonNameLayer(layerName)) return true;
  if (COMMON_FIRST_NAMES.has(lowerWords[0])) return true;
  if (COMMON_LAST_NAMES.has(lowerWords[lowerWords.length - 1])) return true;
  // Inside Profile/Info, only treat 2-word capitalized phrases (not 3-word titles) as names.
  if (isInPersonContext(ancestorPath) && words.length === 2) return true;
  return false;
}
