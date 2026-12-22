import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGES, getLanguage, formatIndianNumber, formatRupees, isValidPin,
  formatPhone, makeUpiId, classifyText, mulberry32, replacementFor,
  planReplacements, assessOverflow, PHRASEBOOK, phrasebookStats,
  lookupPhrase, translateText, planTranslations, buildReport,
  CITY_LOCALITIES, generateLocalAddress,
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
  assert.match(clone.children[1].characters, /കേരളം/);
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
  const initials = translateText("PS", ml, mulberry32(2));
  assert.equal(initials.status, "locale");
  assert.match(initials.text, /^[A-Z]{2}$/);
  // Acronyms are not initials avatars.
  assert.notEqual(translateText("OTP", ml, mulberry32(2)).kind, "initials");
  assert.notEqual(translateText("EMI", ml, mulberry32(2)).kind, "initials");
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
