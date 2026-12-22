# Lipi

**One design, every script.**

Lipi means script. She is a pet from Pixel Culture, and she speaks
your user's language. Every tool we release is a new Indian pet with
its own name, color and personality. Lipi is the first.

Most Indian apps are designed in English first. Then someone asks the
question that breaks the roadmap: what does this look like in Malayalam?
In Marathi? Lipi answers it inside Figma. Select the frames of
your English app, pick a language, and get a full translated copy of
your app on the canvas. Your originals stay exactly where they were.

## What it does

- **Duplicate and translate** is the main flow. Select all the frames of
  your app, choose Malayalam, Hindi, Tamil, Telugu, Kannada, Bengali or
  Marathi, and Lipi clones the frames into their own section to
  the right, named like "Home / Malayalam", and translates everything
  in the clones.
- **Translation the way real apps phrase it.** Not literal word for
  word. A hand written phrasebook of 614 common app strings across
  21 categories: commerce, food delivery, payments, banking, travel,
  grocery, health, education, entertainment, social, forms, system
  messages, onboarding, orders, search, errors and offers, in all
  seven languages. Short, respectful, and keeping the English
  loanwords Indian apps actually keep: OTP, UPI, offer, delivery,
  cart, recharge, wallet, cashback. Every entry carries a confidence
  mark, and the ones that still need a native speaker pass say so.
- **Dynamic strings stay dynamic.** Prices become rupees with Indian
  number grouping (₹1,29,999, lakh and crore style). "50% off",
  "3 items", "Delivery in 30 mins", "Only 2 left", "5 minutes ago",
  "3 days left", "Starting at ₹499", "Up to 10% cashback",
  "Flat ₹200 off", "Buy 2 get 1 free", "Rating 4.5 out of 5",
  "2.5 km away", "Opens at 9 AM", OTP messages, greetings with
  names, dates and times all translate as patterns.
- **Names and addresses become local, not translated.** A Bengaluru
  address does not get transliterated into Malayalam. It becomes a
  proper Kerala address: a seeded house or flat number, a local
  street, a real locality like Kakkanad or Edappally in Kochi, city,
  state, and a PIN from that locality's range. Marathi gets Koregaon
  Park, Hinjewadi and Baner in Pune. Tamil gets Anna Nagar,
  Velachery and T Nagar in Chennai. Each language carries 14 local
  names, 6 cities and 3 real localities per city. Person names in
  greetings, profile headers, sender and receiver lines, delivery
  partner, doctor and teacher names, saved address cards and
  multiline "Deliver to" blocks all localise too, and different
  layers get different people. Phone numbers, UPI ids and initials
  avatars swap to match the region.
- **Nothing gets silently mangled.** Strings the phrasebook and
  patterns cannot handle are kept in English and listed in a
  needs-review report. Click one and Lipi selects that layer.
  You also get counts: translated, local content swapped, kept,
  needs review.
- **Stress test mode** is the secondary function. It duplicates and
  translates, then pushes sentence layers to the longest realistic
  strings so you can see which layouts break, with an overflow report
  on the translated copies.
- The old in-place fill and restore are still there if you want to
  test a single frame without duplicating.

## Honest limits

V1 is a phrasebook plus pattern rules, fully offline. No network
access, no account, nothing leaves your file. That means common app
UI translates well, and arbitrary marketing copy does not. Lipi
will tell you exactly which strings need a human instead of guessing.
Overflow detection is a heuristic, because Figma does not expose a
clipped-text flag. Mixed text styles flatten to the first style and
are counted in the report.

Optional AI translation with your own API key is on the roadmap for
the long tail of copy. It is not in v1, and v1 will never send your
design anywhere.

## Try it locally

1. Clone this repo and run `npm install`, then `npm run build`
2. Open the Figma desktop app
3. Go to Plugins, then Development, then **Import plugin from manifest**
4. Pick `manifest.json` from this folder
5. Select your app frames and run Lipi from the plugins menu

## Development

```
npm install
npm run build      # builds dist/code.js and dist/ui.html
npm test           # unit tests for the translation engine
npm run typecheck  # TypeScript check
```

The interesting logic lives in `src/lib`: the phrasebook, the
translation engine (phrasebook lookup, pattern rules, locale content
swap, review reporting), language datasets with local addresses,
Indian number formatting, and overflow detection. It is pure
TypeScript with no Figma dependency, which is why it is easy to test.
`src/code.ts` is the thin Figma main thread that clones frames and
walks text layers. `src/ui.html` is the panel.

Content is seeded, so the same seed always produces the same names
and addresses. That makes a failing layout reproducible, which
matters when you send the file to a teammate.

## Roadmap

- Optional AI translation with your own API key, for marketing copy
  and the strings the phrasebook cannot cover
- More languages: Gujarati, Punjabi, Odia, Assamese, Urdu
- Mixed script mode, because real Indian apps mix English and
  regional text on the same screen
- A localisation readiness score per frame
- Figma Community release

## Contributing

Native speakers especially welcome. If a phrase sounds like a
textbook instead of an app, open an issue or a pull request with the
correction. Phrasebook fixes are the most valuable contribution this
project can get.

## License

MIT. See [LICENSE](LICENSE).

Built by [akito](https://github.com/not-krishna) at Pixel Culture, between
Trivandrum and Bengaluru.
