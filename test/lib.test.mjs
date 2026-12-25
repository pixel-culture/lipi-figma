import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGES, getLanguage, formatIndianNumber, formatRupees, isValidPin,
  formatPhone, makeUpiId, classifyText, mulberry32, replacementFor,
  planReplacements, assessOverflow, PHRASEBOOK, phrasebookStats,
  lookupPhrase, translateText, planTranslations, buildReport,
  CITY_LOCALITIES, generateLocalAddress,
  matchTargetNodesToMaster, buildStyleSpans,
} from "../dist/lib.mjs";

test("indian number grouping uses lakh and crore style", () => {
  assert.equal(formatIndianNumber(100), "100");
  assert.equal(formatIndianNumber(1000), "1,000");
  assert.equal(formatIndianNumber(100000), "1,00,000");
  assert.equal(formatIndianNumber(12345678), "1,23,45,678");
  assert.equal(formatIndianNumber(1049999), "10,49,999");
  assert.equal(formatRupees(129999), "₹1,29,999");
});

test("pin validation", () => {
  assert.equal(isValidPin("695001"), true);
  assert.equal(isValidPin("560001"), true);
  assert.equal(isValidPin("012345"), false);
  assert.equal(isValidPin("12345"), false);
});

test("phone and upi formatting", () => {
  assert.equal(formatPhone("9876543210"), "+91 98765 43210");
  assert.match(makeUpiId("priya.sharma", 482, 0), /^[a-z]+482@okhdfcbank$/);
});

test("all seven languages present with complete data", () => {
  assert.equal(LANGUAGES.length, 7);
  const codes = LANGUAGES.map((l) => l.code).sort();
  assert.deepEqual(codes, ["bn", "hi", "kn", "ml", "mr", "ta", "te"]);
  for (const lang of LANGUAGES) {
    assert.ok(lang.names.length >= 12, lang.code + " names " + lang.names.length);
    assert.ok(lang.cities.length >= 6, lang.code + " cities " + lang.cities.length);
    for (const city of lang.cities) assert.ok(isValidPin(city.pin), lang.code + " pin " + city.pin);
    for (const key of ["continue", "payNow", "deliveryAddress", "orderPlaced", "addToCart"]) {
      assert.ok(lang.labels[key].length > 0, lang.code + " label " + key);
    }
    assert.ok(lang.longStrings.every((s) => s.length > 60), lang.code + " long strings");
  }
});

test("classifyText recognises common layer content", () => {
  assert.equal(classifyText("Pay now").kind, "label");
  assert.equal(classifyText("Continue").labelKey, "continue");
  assert.equal(classifyText("₹1,299").kind, "money");
  assert.equal(classifyText("+91 98765 43210").kind, "phone");
  assert.equal(classifyText("695001").kind, "pin");
  assert.equal(classifyText("priya482@okhdfcbank").kind, "upi");
  assert.equal(classifyText("John Smith").kind, "name");
  assert.equal(classifyText("12 Jan 2026").kind, "date");
});

test("seeded picker is deterministic", () => {
  const lang = getLanguage("ml");
  const a = replacementFor("Your order will arrive tomorrow morning", lang, mulberry32(7), "realistic");
  const b = replacementFor("Your order will arrive tomorrow morning", lang, mulberry32(7), "realistic");
  assert.equal(a, b);
});

test("label replacement returns the language label", () => {
  const ml = getLanguage("ml");
  assert.equal(replacementFor("Pay now", ml, mulberry32(1), "realistic"), ml.labels.payNow);
  const ta = getLanguage("ta");
  assert.equal(replacementFor("Delivery address", ta, mulberry32(1), "realistic"), ta.labels.deliveryAddress);
});

test("stress mode produces longer strings than realistic mode", () => {
  const lang = getLanguage("hi");
  const original = "Your order will arrive tomorrow morning at your home";
  const realistic = replacementFor(original, lang, mulberry32(3), "realistic");
  const stress = replacementFor(original, lang, mulberry32(3), "stress");
  assert.ok(stress.length > realistic.length);
});

test("planReplacements skips empty layers and keeps ids", () => {
  const lang = getLanguage("kn");
  const plan = planReplacements(
    [
      { id: "1", name: "Title", characters: "Welcome" },
      { id: "2", name: "Empty", characters: "   " },
      { id: "3", name: "Price", characters: "$49" },
    ],
    lang, 42, "realistic"
  );
  assert.equal(plan.length, 2);
  assert.equal(plan[0].id, "1");
  assert.match(plan[1].replacement, /^₹/);
});

test("overflow assessment flags fixed boxes and growth", () => {
  const fixed = assessOverflow({ width: 100, height: 20 }, { width: 100, height: 20 }, "NONE", 10, 30);
  assert.equal(fixed.status, "truncation-risk");
  const grew = assessOverflow({ width: 100, height: 20 }, { width: 100, height: 44 }, "HEIGHT", 10, 30);
  assert.equal(grew.status, "grew");
  const ok = assessOverflow({ width: 100, height: 20 }, { width: 102, height: 20 }, "WIDTH_AND_HEIGHT", 10, 11);
  assert.equal(ok.status, "ok");
});

test("mock figma main thread flow: plan, apply, restore", () => {
  // Minimal mock of the figma global surface the plugin relies on.
  const store = new Map();
  const mockNode = (id, characters) => ({
    id, type: "TEXT", characters,
    getPluginData: (k) => store.get(id + k) || "",
    setPluginData: (k, v) => store.set(id + k, v),
  });
  const nodes = [mockNode("a", "Pay now"), mockNode("b", "John Smith")];
  const lang = getLanguage("bn");
  const plan = planReplacements(
    nodes.map((n) => ({ id: n.id, name: n.id, characters: n.characters })),
    lang, 42, "realistic"
  );
  for (const item of plan) {
    const node = nodes.find((n) => n.id === item.id);
    node.setPluginData("original", item.original);
    node.characters = item.replacement;
  }
  assert.notEqual(nodes[0].characters, "Pay now");
  for (const node of nodes) node.characters = node.getPluginData("original");
  assert.equal(nodes[0].characters, "Pay now");
  assert.equal(nodes[1].characters, "John Smith");
});

test("phrasebook is large, categorised and complete in all languages", () => {
  const stats = phrasebookStats();
  assert.ok(stats.total >= 550, "total entries " + stats.total);
  for (const cat of ["navigation","actions","commerce","food","payments","onboarding","profile","orders","search","errors","offers","time","banking","travel","grocery","health","education","entertainment","social","forms","system"]) {
    assert.ok(stats[cat] >= 8, cat + " has " + stats[cat]);
  }
  for (const entry of PHRASEBOOK) {
    for (const code of ["ml","hi","ta","te","kn","bn","mr"]) {
      assert.ok(entry.translations[code] && entry.translations[code].length > 0,
        entry.en + " missing " + code);
    }
    assert.ok(entry.confidence > 0 && entry.confidence <= 1);
  }
  const seen = new Set();
  for (const entry of PHRASEBOOK) {
    const key = entry.en.trim().toLowerCase()
      .replace(/[.!?:;]+$/g, "").replace(/\s+/g, " ");
    assert.ok(!seen.has(key), "duplicate phrase " + entry.en);
    seen.add(key);
    assert.ok([1, 0.8, 0.6].includes(entry.confidence),
      entry.en + " confidence " + entry.confidence);
  }
});

test("phrasebook lookup normalises case and punctuation", () => {
  assert.equal(lookupPhrase("  PAY NOW. ").en, "Pay now");
  assert.equal(lookupPhrase("add to cart").category, "commerce");
  assert.equal(lookupPhrase("some unknown marketing line"), undefined);
});

test("translateText uses natural phrasebook phrasing", () => {
  const ml = getLanguage("ml");
  const r = translateText("Add to cart", ml, mulberry32(1));
  assert.equal(r.status, "translated");
  assert.equal(r.text, "കാർട്ടിലേക്ക് ചേർക്കുക");
  const mr = getLanguage("mr");
  assert.equal(translateText("Cash on delivery", mr, mulberry32(1)).text, "डिलिव्हरीच्या वेळी रोख");
});

test("pattern translation handles dynamic strings", () => {
  const hi = getLanguage("hi");
  assert.equal(translateText("50% off", hi, mulberry32(1)).text, "50% छूट");
  assert.equal(translateText("3 items", hi, mulberry32(1)).status, "pattern");
  assert.match(translateText("Delivery in 30 mins", hi, mulberry32(1)).text, /30/);
  assert.equal(translateText("₹1,29,999", hi, mulberry32(1)).text, "₹1,29,999");
  assert.equal(translateText("$49", hi, mulberry32(1)).text, "₹49");
  assert.match(translateText("Your OTP is 482913. Do not share it with anyone.", hi, mulberry32(1)).text, /482913/);
  assert.match(translateText("Arriving by Tomorrow, 5 PM", hi, mulberry32(1)).text, /कल/);
  assert.match(translateText("12 Jan 2026", hi, mulberry32(1)).text, /जन/);
  assert.match(translateText("Only 2 left in stock", hi, mulberry32(1)).text, /^2 /);
  assert.match(translateText("Free delivery above ₹499", hi, mulberry32(1)).text, /₹499/);
  assert.equal(translateText("5 minutes ago", hi, mulberry32(1)).text, "5 मिनट पहले");
  assert.equal(translateText("2 hours ago", hi, mulberry32(1)).text, "2 घंटे पहले");
  assert.equal(translateText("3 days left", hi, mulberry32(1)).text, "3 दिन बचे हैं");
  assert.match(translateText("Starting at ₹499", hi, mulberry32(1)).text, /₹499/);
  assert.match(translateText("Up to 10% cashback", hi, mulberry32(1)).text, /10%.*कैशबैक/);
  assert.match(translateText("Flat ₹200 off", hi, mulberry32(1)).text, /₹200.*छूट/);
  assert.match(translateText("Buy 2 get 1 free", hi, mulberry32(1)).text, /^2 .*1 /);
  assert.equal(translateText("Rating 4.5 out of 5", hi, mulberry32(1)).text, "रेटिंग 4.5/5");
  assert.equal(translateText("2.5 km away", hi, mulberry32(1)).status, "pattern");
  assert.match(translateText("Opens at 9 AM", hi, mulberry32(1)).text, /9/);
  assert.match(translateText("Closes at 10 PM", hi, mulberry32(1)).text, /10/);
  for (const code of ["ml","ta","te","kn","bn","mr"]) {
    const lang = getLanguage(code);
    for (const s of ["5 minutes ago","Starting at ₹999","Buy 2 get 1 free","Opens at 8 AM"]) {
      assert.equal(translateText(s, lang, mulberry32(1)).status, "pattern", code + " " + s);
    }
  }
});

test("locale swap gives proper local addresses per language", () => {
  const ml = getLanguage("ml");
  const r = translateText("Flat 4B, MG Road, Bengaluru, Karnataka 560001", ml, mulberry32(5));
  assert.equal(r.status, "locale");
  assert.match(r.text, /കേരളം/);
  assert.match(r.text, /69\d{4}|68\d{4}|67\d{4}/);
  const mr = getLanguage("mr");
  const r2 = translateText("House 12, FC Road, Pune, Maharashtra 411005", mr, mulberry32(5));
  assert.match(r2.text, /महाराष्ट्र/);
  const city = translateText("Mumbai, Maharashtra", ml, mulberry32(2));
  assert.equal(city.status, "locale");
  assert.ok(!city.text.includes("Mumbai"));
});

test("unknown strings are kept and flagged for review, never mangled", () => {
  const ta = getLanguage("ta");
  const original = "Handcrafted joy for your everyday rituals";
  const r = translateText(original, ta, mulberry32(1));
  assert.equal(r.status, "review");
  assert.equal(r.text, original);
  assert.equal(translateText("4.5", ta, mulberry32(1)).status, "kept");
  assert.equal(translateText("hello@example.com", ta, mulberry32(1)).status, "kept");
});

test("greeting with name becomes local greeting and local name", () => {
  const kn = getLanguage("kn");
  const r = translateText("Hi, Priya", kn, mulberry32(3));
  assert.equal(r.status, "pattern");
  assert.ok(!r.text.includes("Priya"));
});

test("planTranslations and buildReport count every status", () => {
  const bn = getLanguage("bn");
  const plan = planTranslations([
    { id: "1", name: "Button", characters: "Pay now" },
    { id: "2", name: "Offer", characters: "50% off" },
    { id: "3", name: "Name", characters: "John Smith" },
    { id: "4", name: "Price", characters: "₹999" },
    { id: "5", name: "Headline", characters: "Crafted for the modern Indian home" },
    { id: "6", name: "Empty", characters: "  " },
  ], bn, 42);
  assert.equal(plan.length, 5);
  const report = buildReport(plan);
  assert.equal(report.total, 5);
  assert.equal(report.translated, 1);
  assert.equal(report.pattern, 2);
  assert.equal(report.locale, 1);
  assert.equal(report.review.length, 1);
  assert.equal(report.review[0].id, "5");
});

test("mock figma clone and translate flow leaves originals untouched", () => {
  const makeText = (id, characters) => ({ id, type: "TEXT", name: id, characters });
  const original = {
    id: "frame1", type: "FRAME", name: "Home", x: 0, y: 0, width: 390, height: 844,
    children: [makeText("t1", "Pay now"), makeText("t2", "Flat 4B, MG Road, Bengaluru 560001")],
    clone() {
      return {
        ...this, id: "frame1-copy",
        children: this.children.map((c) => ({ ...c, id: c.id + "-copy" })),
      };
    },
  };
  const clone = original.clone();
  clone.name = original.name + " / Malayalam";
  clone.x = original.x + original.width + 240;
  const ml = getLanguage("ml");
  const plan = planTranslations(
    clone.children.map((n) => ({ id: n.id, name: n.name, characters: n.characters })), ml, 42);
  for (const item of plan) {
    clone.children.find((n) => n.id === item.id).characters = item.text;
  }
  assert.equal(original.children[0].characters, "Pay now");
  assert.equal(clone.children[0].characters, "ഇപ്പോൾ പണമടയ്ക്കുക");
  assert.match(clone.children[1].characters, /69\d{4}|68\d{4}|67\d{4}/);
  assert.equal(clone.name, "Home / Malayalam");
});

test("datasets carry local addresses and sample words", () => {
  for (const lang of LANGUAGES) {
    assert.ok(lang.sampleWord.length > 0, lang.code + " sample");
    assert.ok(lang.addresses.length >= 3, lang.code + " addresses");
    assert.ok(lang.latinNames.length >= 12, lang.code + " latin names");
    for (const a of lang.addresses) assert.ok(isValidPin(a.pin), lang.code + " address pin");
  }
  const mlCities = getLanguage("ml").addresses.map((a) => a.city);
  assert.ok(mlCities.includes("തിരുവനന്തപുരം"));
  const mrCities = getLanguage("mr").addresses.map((a) => a.city);
  assert.ok(mrCities.includes("पुणे") && mrCities.includes("मुंबई"));
});

test("localities: 6 cities, 3 real localities each, PIN in city range", () => {
  for (const lang of LANGUAGES) {
    const perCity = CITY_LOCALITIES[lang.code];
    assert.equal(perCity.length, lang.cities.length, lang.code + " locality cities");
    assert.ok(perCity.length >= 6, lang.code + " at least 6 cities");
    perCity.forEach((localities, i) => {
      assert.equal(localities.length, 3, lang.code + " " + lang.cities[i].city);
      for (const [area, pin] of localities) {
        assert.ok(area.length > 0);
        assert.ok(isValidPin(pin), lang.code + " " + area + " pin " + pin);
        assert.equal(pin.slice(0, 3), lang.cities[i].pin.slice(0, 3),
          lang.code + " " + area + " pin " + pin + " not in " + lang.cities[i].city + " range");
      }
    });
  }
});

test("generated address locality belongs to its city and PIN matches", () => {
  for (const lang of LANGUAGES) {
    for (let seed = 1; seed <= 25; seed++) {
      const a = generateLocalAddress(lang, mulberry32(seed * 97));
      const cityIdx = lang.cities.findIndex((c) => c.city === a.city);
      assert.ok(cityIdx >= 0, lang.code + " city " + a.city);
      const match = CITY_LOCALITIES[lang.code][cityIdx]
        .find(([area, pin]) => area === a.area && pin === a.pin);
      assert.ok(match, lang.code + " locality " + a.area + " / " + a.pin + " in " + a.city);
      assert.equal(a.state, lang.cities[cityIdx].state);
      assert.match(a.line, /\d/);
    }
  }
});

test("duplicate flow localizes names and full addresses per language", () => {
  for (const lang of LANGUAGES) {
    const original = {
      id: "f", name: "Checkout", children: [
        { id: "1", name: "Greeting", characters: "Good morning, Priya" },
        { id: "2", name: "Profile", characters: "John Smith" },
        { id: "3", name: "Partner", characters: "Delivery partner: Ramesh Kumar" },
        { id: "4", name: "Doctor", characters: "Dr. Sharma" },
        { id: "5", name: "Address", characters: "Flat 4B, MG Road, Indiranagar, Bengaluru, Karnataka 560038" },
        { id: "6", name: "Card", characters: "Home - House 12, FC Road, Pune, Maharashtra 411005" },
        { id: "7", name: "Block", characters: "Deliver to\nPriya Sharma\nFlat 9, Park Street, Kolkata, West Bengal 700016" },
      ],
    };
    const clone = JSON.parse(JSON.stringify(original));
    const plan = planTranslations(clone.children, lang, 1234);
    for (const item of plan) {
      clone.children.find((n) => n.id === item.id).characters = item.text;
    }
    // Originals untouched.
    assert.equal(original.children[1].characters, "John Smith");
    assert.match(original.children[4].characters, /Bengaluru/);
    // No English names or cities survive in the clone.
    const joined = clone.children.map((n) => n.characters).join("\n");
    for (const en of ["Priya", "John Smith", "Ramesh", "Sharma", "Bengaluru", "Pune", "Kolkata", "MG Road", "FC Road", "Park Street", "Deliver to"]) {
      assert.ok(!joined.includes(en), lang.code + " still contains " + en + ": " + joined);
    }
    // Address carries a local PIN and state.
    assert.match(clone.children[4].characters, /[1-9]\d{5}/);
    assert.ok(clone.children[4].characters.includes(
      lang.cities.find((c) => clone.children[4].characters.includes(c.city)).state));
    // Multiline block keeps its 3 lines.
    assert.equal(clone.children[6].characters.split("\n").length, 3);
    // Deterministic: same seed, same plan.
    const again = planTranslations(original.children, lang, 1234);
    assert.deepEqual(again.map((x) => x.text), plan.map((x) => x.text));
  }
});

test("name detection covers first names, titles, labels and initials", () => {
  const ml = getLanguage("ml");
  assert.equal(translateText("Priya", ml, mulberry32(2)).status, "locale");
  assert.match(translateText("Dr. Sharma", ml, mulberry32(2)).text, /^ഡോ\./);
  assert.match(translateText("Teacher: Anita Verma", ml, mulberry32(2)).text, /^അധ്യാപകൻ: /);
  assert.match(translateText("Sender: Rohit Yadav", ml, mulberry32(2)).text, /^അയച്ചയാൾ: /);
  const initials = translateText("PS", ml, mulberry32(2), "Avatar Initials");
  assert.equal(initials.status, "locale");
  assert.match(initials.text, /^[A-Z]{2}$/);
  // Without an avatar layer hint, bare uppercase tokens are not turned into initials.
  assert.notEqual(translateText("PS", ml, mulberry32(2)).kind, "initials");
  // Acronyms are not initials avatars even on avatar-named layers.
  assert.notEqual(translateText("OTP", ml, mulberry32(2), "Avatar").kind, "initials");
  assert.notEqual(translateText("EMI", ml, mulberry32(2), "Avatar").kind, "initials");
  assert.notEqual(translateText("ETA", ml, mulberry32(2)).kind, "initials");
  assert.notEqual(translateText("COD", ml, mulberry32(2)).kind, "initials");
  assert.notEqual(translateText("VIP", ml, mulberry32(2)).kind, "initials");
});

test("random Title Case UI headings are never turned into person names", () => {
  const ml = getLanguage("ml");
  const uiHeadings = [
    "Order Summary",
    "Credit Card",
    "Saved Cards",
    "Bank Transfer",
    "Top Picks",
    "Best Sellers",
    "Fresh Fruits",
    "Track Order",
    "Customer Care",
    "Dark Mode",
    "Cheese Burst Pizza",
    "Paneer Butter Masala",
    "HDFC Bank",
    "Flash Sale",
    "Quick Actions",
    "Account Details",
  ];
  for (const heading of uiHeadings) {
    const r = translateText(heading, ml, mulberry32(9));
    assert.notEqual(r.kind, "name", heading + " was misclassified as a person name: " + r.text);
    assert.notEqual(r.kind, "first-name", heading + " was misclassified as a first name: " + r.text);
  }
  // Explicit person-name layer hint still localizes cleanly.
  const hinted = translateText("Zoya Kapoor", ml, mulberry32(9), "Customer Name");
  assert.equal(hinted.kind, "name");
  assert.equal(hinted.status, "locale");
});

test("course, school, subject and entity name layers are never turned into person names", () => {
  const ml = getLanguage("ml");
  const cases = [
    ["Applied Physics", "Course Name"],
    ["Organic Chemistry", "Course Name"],
    ["React Bootcamp", "Course Name"],
    ["Digital Marketing", "Course Name"],
    ["Early Childhood", "Course Name"],
    ["Spoken English", "Subject Name"],
    ["Greenwood Public", "School Name"],
    ["Morning Batch", "Batch Name"],
    ["Data Structures", "Module Name"],
    ["Annual Summit", "Event Name"],
    ["Teachers Connect", "App Name"],
    ["Horizon Labs", "Company Name"],
    ["Mathematics Foundation", "Teacher Name"],
    ["English Literature", "Student Name"],
    ["Biology Basics", "Name"],
  ];
  for (const [text, layerName] of cases) {
    const r = translateText(text, ml, mulberry32(11), layerName);
    assert.notEqual(r.kind, "name", `${layerName} ("${text}") became a person name: ${r.text}`);
    assert.notEqual(r.kind, "first-name", `${layerName} ("${text}") became a first name: ${r.text}`);
  }
  // Real person names on explicit person-role layers still localize properly.
  for (const [text, layerName] of [
    ["Zoya Kapoor", "Teacher Name"],
    ["Aarav Patel", "Student Name"],
    ["Maya Lin", "Customer Name"],
  ]) {
    const r = translateText(text, ml, mulberry32(11), layerName);
    assert.equal(r.kind, "name", `${layerName} ("${text}") should localize as name`);
    assert.equal(r.status, "locale");
  }
});

test("greetings do not randomize non-name words", () => {
  const hi = getLanguage("hi");
  for (const s of ["Welcome Home", "Hi there", "Good morning everyone", "Welcome New User"]) {
    const r = translateText(s, hi, mulberry32(4));
    assert.notEqual(r.kind, "greeting", s + " became greeting name: " + r.text);
  }
  const real = translateText("Hi, Priya", hi, mulberry32(4));
  assert.equal(real.kind, "greeting");
});

test("new dynamic patterns, arrows and compound metadata rows", () => {
  const hi = getLanguage("hi");
  assert.equal(translateText("See all →", hi, mulberry32(1)).text, "सभी देखें →");
  assert.equal(translateText("View all >", hi, mulberry32(1)).text, "सभी देखें >");
  assert.match(translateText("ETA: 25 mins", hi, mulberry32(1)).text, /25/);
  assert.match(translateText("Arrives in 15 mins", hi, mulberry32(1)).text, /15/);
  assert.match(translateText("Delivered on 12 Jan 2026", hi, mulberry32(1)).text, /12.*2026/);
  assert.equal(translateText("Save 20%", hi, mulberry32(1)).status, "pattern");
  assert.match(translateText("₹499/mo", hi, mulberry32(1)).text, /₹499/);
  const compound = translateText("30 mins • 2.5 km away", hi, mulberry32(1));
  assert.equal(compound.status, "pattern");
  assert.match(compound.text, /30.*•.*2\.5/);
});

test("matchTargetNodesToMaster matches by path, then name, then order", () => {
  const masters = [
    { id: "m1", name: "Title", path: "Header/Title", characters: "Home" },
    { id: "m2", name: "Price", path: "Card/Price", characters: "₹499" },
    { id: "m3", name: "CTA", path: "Footer/CTA", characters: "Pay now" },
  ];
  const targets = [
    { id: "t1", name: "Title", path: "Header/Title", characters: "Old" },
    { id: "t2", name: "Price", path: "Different/Price", characters: "Old" },
    { id: "t3", name: "ButtonLabel", path: "Other/ButtonLabel", characters: "Old" },
  ];
  const matches = matchTargetNodesToMaster(masters, targets);
  assert.deepEqual(matches, [
    { targetId: "t1", masterId: "m1", matchBy: "path" },
    { targetId: "t2", masterId: "m2", matchBy: "name" },
    { targetId: "t3", masterId: "m3", matchBy: "order" },
  ]);
});

test("buildStyleSpans preserves multiline, label:value and inline styles", () => {
  const multi = buildStyleSpans(
    "Title\nBody text",
    "ശീർഷകം\nവലിയ വിവരണം ഇവിടെ",
    [{ start: 0, end: 5 }, { start: 5, end: 15 }]
  );
  assert.equal(multi.length, 2);
  assert.equal(multi[0].segmentIndex, 0);
  assert.equal(multi[1].segmentIndex, 1);

  const labelled = buildStyleSpans(
    "Total: ₹100",
    "ആകെ: ₹1,000",
    [{ start: 0, end: 6 }, { start: 6, end: 11 }]
  );
  assert.equal(labelled.length, 2);
  assert.equal(labelled[0].start, 0);
  assert.equal(labelled[0].end, 4);
  assert.equal(labelled[0].segmentIndex, 0);
  assert.equal(labelled[1].segmentIndex, 1);
  assert.equal(labelled[1].end, "ആകെ: ₹1,000".length);
});

test("manual layer type overrides force the selected local type", () => {
  const ml = getLanguage("ml");
  const nameRes = translateText("Order Summary", ml, mulberry32(3), "Row Title", "name");
  assert.equal(nameRes.kind, "manual:name");
  assert.equal(nameRes.status, "locale");
  assert.equal(nameRes.confidence, 1);

  const addrRes = translateText("Some random label", ml, mulberry32(3), "Field", "address");
  assert.equal(addrRes.kind, "manual:address");
  assert.match(addrRes.text, /കേരളം/);
  assert.match(addrRes.text, /[1-9]\d{5}/);

  const pinRes = translateText("000000", ml, mulberry32(3), "PIN", "pin");
  assert.equal(pinRes.kind, "manual:pin");
  assert.match(pinRes.text, /^[1-9]\d{5}$/);

  const phoneRes = translateText("Call us", ml, mulberry32(3), "Phone", "phone");
  assert.equal(phoneRes.kind, "manual:phone");
  assert.match(phoneRes.text, /^\+91 [6-9]\d{4} \d{5}$/);

  const upiRes = translateText("Pay here", ml, mulberry32(3), "UPI", "upi");
  assert.equal(upiRes.kind, "manual:upi");
  assert.match(upiRes.text, /@/);

  const moneyRes = translateText("999", ml, mulberry32(3), "Amount", "money");
  assert.equal(moneyRes.kind, "manual:money");
  assert.equal(moneyRes.text, "₹999");

  const keepRes = translateText("Pay now", ml, mulberry32(3), "Brand", "keep");
  assert.equal(keepRes.kind, "manual:keep");
  assert.equal(keepRes.text, "Pay now");

  const plan = planTranslations([
    { id: "1", name: "L1", characters: "Box A", typeOverride: "name" },
    { id: "2", name: "L2", characters: "Box B", typeOverride: "name" },
    { id: "3", name: "L3", characters: "Pay now", typeOverride: "keep" },
  ], ml, 42);
  assert.equal(plan[0].kind, "manual:name");
  assert.equal(plan[1].kind, "manual:name");
  assert.notEqual(plan[0].text, plan[1].text);
  assert.equal(plan[2].text, "Pay now");
});

test("common tab, feed, education and profile words translate properly", () => {
  for (const code of ["ml", "hi", "ta", "te", "kn", "bn", "mr"]) {
    const lang = getLanguage(code);
    for (const word of ["Recommended", "Activity", "Overview", "Dashboard", "Attendance", "Info", "Bio", "Completed", "Pending", "Schedule"]) {
      const r = translateText(word, lang, mulberry32(1));
      assert.equal(r.status, "translated", code + " " + word + " status=" + r.status);
      assert.notEqual(r.text, word, code + " " + word + " stayed English");
    }
  }
});

test("names inside Profile or Info frames localize while UI words stay safe", () => {
  const ml = getLanguage("ml");
  const insideProfile = translateText("Raghav Pillai", ml, mulberry32(5), "Text 1", undefined, "Home / Profile / Header");
  assert.equal(insideProfile.kind, "name");
  assert.equal(insideProfile.status, "locale");

  const firstInsideInfo = translateText("Maya", ml, mulberry32(5), "Text", undefined, "Tab / Info");
  assert.equal(firstInsideInfo.kind, "first-name");
  assert.equal(firstInsideInfo.status, "locale");

  // UI/education words inside Profile/Info must still translate or stay safe — never become person names.
  assert.equal(translateText("Recommended", ml, mulberry32(5), "Title", undefined, "Profile / Info").status, "translated");
  assert.equal(translateText("Activity", ml, mulberry32(5), "Tab", undefined, "Profile").status, "translated");
  assert.notEqual(translateText("Applied Physics", ml, mulberry32(5), "Course Name", undefined, "Profile / Info").kind, "name");
  assert.notEqual(translateText("Recommended Workshops", ml, mulberry32(5), "Text", undefined, "Profile / Info").kind, "name");
  assert.notEqual(translateText("Learning Journey", ml, mulberry32(5), "Text", undefined, "Profile / Info").kind, "name");
  assert.notEqual(translateText("Completed Assignments", ml, mulberry32(5), "Text", undefined, "Profile / Info").kind, "name");
});

test("recommended multi-word phrases, sign in/out and offline phrase composer", () => {
  for (const code of ["ml", "hi", "ta", "te", "kn", "bn", "mr"]) {
    const lang = getLanguage(code);
    for (const s of [
      "Recommended Courses",
      "Recommended Activity",
      "Recommended Activities",
      "Featured Courses",
      "Popular Courses",
      "Sign In",
      "Sign Out",
    ]) {
      const r = translateText(s, lang, mulberry32(1));
      assert.equal(r.status, "translated", code + " " + s + " status=" + r.status);
      assert.notEqual(r.text, s, code + " " + s + " stayed English");
    }
  }
  const hi = getLanguage("hi");
  assert.equal(translateText("Upcoming classes", hi, mulberry32(1)).kind, "composed");
  assert.equal(translateText("Saved lessons", hi, mulberry32(1)).kind, "composed");
});

test("custom offline local library overrides built-in translations", () => {
  const ml = getLanguage("ml");
  const lib = { "recommended courses": { ml: "പ്രത്യേക കോഴ്സുകൾ" } };
  const r = translateText("Recommended Courses", ml, mulberry32(1), "Heading", undefined, "Home", lib);
  assert.equal(r.kind, "local-library");
  assert.equal(r.text, "പ്രത്യേക കോഴ്സുകൾ");
  assert.equal(r.confidence, 1);
});

test("chatbot, auth and sentence-pair phrases translate across all languages", () => {
  for (const code of ["ml", "hi", "ta", "te", "kn", "bn", "mr"]) {
    const lang = getLanguage(code);
    for (const s of [
      "Chatbot",
      "Already have an account",
      "Already have an account? Sign in",
      "Don't have an account? Sign up",
      "Create an account",
      "Sign In",
      "Sign Out",
      "Or continue with",
      "Remember me",
    ]) {
      const r = translateText(s, lang, mulberry32(1));
      assert.equal(r.status, "translated", code + " " + s + " status=" + r.status);
      assert.notEqual(r.text, s, code + " " + s + " stayed English");
    }
  }
});

test("soft line breaks, invisible chars, mixed-language multiline and prefix phrases", () => {
  const ml = getLanguage("ml");
  // Invisible unicode & non-breaking space around Activity
  const act = translateText("Activity\u00A0\u200B", ml, mulberry32(1));
  assert.equal(act.status, "translated");
  assert.equal(act.text, "പ്രവർത്തനങ്ങൾ");

  // Figma soft line break (\u2028) with English + Malayalam mixed lines
  const mixed = translateText("Sign In to\u2028മലയാളം", ml, mulberry32(1));
  assert.equal(mixed.kind, "multiline");
  assert.equal(mixed.status, "translated");
  assert.ok(mixed.text.includes("സൈൻ ഇൻ"), "should translate Sign In to: " + mixed.text);
  assert.ok(mixed.text.includes("മലയാളം"), "should preserve Malayalam line: " + mixed.text);

  // Prefix phrases followed by app name
  const welcome = translateText("Welcome to Lipi", ml, mulberry32(1));
  assert.equal(welcome.kind, "prefix-phrase");
  assert.ok(welcome.text.includes("Lipi"));
  const signInTo = translateText("Sign in to Teachers Connect", ml, mulberry32(1));
  assert.equal(signInTo.kind, "prefix-phrase");
  assert.ok(signInTo.text.includes("Teachers Connect"));

  // Wrapped single phrase across multiple lines
  const wrapped = translateText("Already have\nan account?", ml, mulberry32(1));
  assert.equal(wrapped.status, "translated");
  assert.equal(wrapped.kind, "multiline-whole");
  assert.equal(wrapped.text.split("\n").length, 2);

  const wrappedRec = translateText("Recommended\nfor you", ml, mulberry32(1));
  assert.equal(wrappedRec.status, "translated");
  assert.equal(wrappedRec.kind, "multiline-whole");

  // Multi-term phrases joined by / or &
  const multiSlash = translateText("Login / Sign up", ml, mulberry32(1));
  assert.equal(multiSlash.status, "translated");
  assert.equal(multiSlash.kind, "multi-term");
  assert.ok(multiSlash.text.includes(" / "));

  const multiAmp = translateText("Activity & Progress", ml, mulberry32(1));
  assert.equal(multiAmp.status, "translated");
  assert.equal(multiAmp.kind, "multi-term");
  assert.ok(multiAmp.text.includes(" & "));

  // Required markers (*), (N) count badges, leading symbols & numeric stats
  const reqEmail = translateText("Email *", ml, mulberry32(1));
  assert.equal(reqEmail.status, "translated");
  assert.ok(reqEmail.text.endsWith("*"), "keeps *: " + reqEmail.text);

  const countTab = translateText("Courses (12)", ml, mulberry32(1));
  assert.equal(countTab.status, "translated");
  assert.ok(countTab.text.endsWith("(12)"), "keeps count: " + countTab.text);

  const leadCheck = translateText("✓ Verified", ml, mulberry32(1));
  assert.equal(leadCheck.status, "translated");
  assert.ok(leadCheck.text.startsWith("✓ "), "keeps icon: " + leadCheck.text);

  assert.equal(translateText("12 Courses", ml, mulberry32(1)).kind, "count-noun");
  assert.equal(translateText("7 Days", ml, mulberry32(1)).kind, "count-noun");
  assert.equal(translateText("85% Complete", ml, mulberry32(1)).kind, "percent-complete");
  assert.equal(translateText("Step 1 of 3", ml, mulberry32(1)).kind, "step-of");
  assert.equal(translateText("2h 30m", ml, mulberry32(1)).kind, "duration-hm");
  assert.equal(translateText("10 mins read", ml, mulberry32(1)).kind, "mins-suffix");

  // Everyday words added across all 7 languages
  for (const code of ["ml", "hi", "ta", "te", "kn", "bn", "mr"]) {
    const lang = getLanguage(code);
    for (const w of ["Activity", "Activity feed", "Create your account", "Explore", "Recent", "Bookmarks", "History", "Refresh", "Goals", "Level"]) {
      const r = translateText(w, lang, mulberry32(1));
      assert.equal(r.status, "translated", code + " " + w);
      assert.notEqual(r.text, w, code + " " + w);
    }
  }
});

test("addresses match approximate original length", () => {
  const ml = getLanguage("ml");
  const shortAddr = translateText("MG Road, Kochi 682001", ml, mulberry32(7));
  const longAddr = translateText("Flat 14B, Marine Drive Road, Ernakulam South, Kochi, Kerala 682016", ml, mulberry32(7));
  assert.equal(shortAddr.status, "locale");
  assert.equal(longAddr.status, "locale");
  assert.ok(shortAddr.text.length < longAddr.text.length,
    `short (${shortAddr.text.length}) should be shorter than long (${longAddr.text.length})`);
  assert.ok(shortAddr.text.length <= 36, "short address too long: " + shortAddr.text);
});

test("different layers get different local names", () => {
  const hi = getLanguage("hi");
  const nodes = Array.from({ length: 8 }, (_, i) => ({
    id: String(i), name: "Name" + i, characters: "John Smith",
  }));
  const plan = planTranslations(nodes, hi, 77);
  const unique = new Set(plan.map((p) => p.text));
  assert.ok(unique.size >= 6, "unique names " + unique.size);
});

test("crore-scale rupee prices retain fractional amounts in dynamic labels", () => {
  const hi = getLanguage("hi");
  const cases = [
    ["INR 12,345,678.75", "₹1,23,45,678.75", "money"],
    ["Total: ₹12,345,678.75", "कुल ₹1,23,45,678.75", "total-amount"],
    ["₹12345678/year", "₹1,23,45,678/साल", "money-recurring"],
    ["10% off up to ₹1,23,456.75", "10% छूट, ₹1,23,456.75 तक", "percent-off"],
    ["Save ₹1,23,456.75", "₹1,23,456.75 बचाएं", "save-amount"],
    ["Free delivery on orders above ₹12,345,678.75", "₹1,23,45,678.75 से ऊपर मुफ़्त डिलीवरी", "free-above"],
  ];
  for (const [source, expected, kind] of cases) {
    const result = translateText(source, hi, mulberry32(7));
    assert.equal(result.status, "pattern", source);
    assert.equal(result.kind, kind, source);
    assert.equal(result.text, expected, source);
  }
});

test("rating counts and compound delivery metadata preserve numeric values", () => {
  const hi = getLanguage("hi");
  const cases = [
    ["4.8 (1,234,567 reviews)", "4.8 (12,34,567 रेटिंग)", "rating"],
    ["1,23,456 followers", "1,23,456 फ़ॉलोअर", "count-noun"],
    ["2.5K views", "2.5K व्यूज़", "count-noun"],
    ["0 products", "0 आइटम", "item-count"],
    ["4.6 (12,34,567 reviews) • 1 minute", "4.6 (12,34,567 रेटिंग) • 1 मिनट", "compound"],
  ];
  for (const [source, expected, kind] of cases) {
    const result = translateText(source, hi, mulberry32(7));
    assert.equal(result.status, "pattern", source);
    assert.equal(result.kind, kind, source);
    assert.equal(result.text, expected, source);
  }
});

test("delivery durations use singular and plural minute forms consistently", () => {
  for (const code of ["ml", "hi", "ta", "te", "kn", "bn", "mr"]) {
    const lang = getLanguage(code);
    for (const [source, minutes] of [["Delivery in 1 minute", "1 minute"], ["Delivery in 2 minutes", "2 minutes"]]) {
      const result = translateText(source, lang, mulberry32(7));
      const duration = translateText(minutes, lang, mulberry32(7));
      assert.equal(result.kind, "delivery-in", code);
      assert.equal(result.status, "pattern", code);
      assert.ok(result.text.startsWith(duration.text + " "), code + ": " + source);
    }
  }
});

test("delivery date and midnight time patterns retain exact numeric components", () => {
  const hi = getLanguage("hi");
  const arriving = translateText("Arriving by Tomorrow, 12:05 AM", hi, mulberry32(7));
  assert.equal(arriving.kind, "arriving");
  assert.equal(arriving.text, "कल पहुंचेगा, 12:05 सुबह");
  const ordered = translateText("Ordered on 29 February 2024", hi, mulberry32(7));
  assert.equal(ordered.kind, "status-date");
  assert.equal(ordered.text, "ऑर्डर किया 29 फ़र 2024");
});

test("protected labels and unknown brands retain exact text, including leading zeros", () => {
  const hi = getLanguage("hi");
  for (const source of ["  OTP  ", "000482", "sample482@upi", "Acmeworks Studio™"]) {
    const result = translateText(source, hi, mulberry32(7), "Brand", "keep");
    assert.equal(result.status, "kept", source);
    assert.equal(result.kind, "manual:keep", source);
    assert.equal(result.text, source);
  }
  const otp = translateText("Your OTP is 000482. Do not share it with anyone.", hi, mulberry32(7));
  assert.equal(otp.kind, "otp");
  assert.equal(otp.text, "आपका OTP है 000482. किसी के साथ साझा न करें.");
  const brand = translateText("Acmeworks Studio™", hi, mulberry32(7));
  assert.equal(brand.status, "review");
  assert.equal(brand.text, "Acmeworks Studio™");
});
