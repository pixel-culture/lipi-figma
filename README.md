<div align="center">

<img src="assets/icon-128.png" alt="Lipi by Pixel Culture Figma plugin icon" width="88" height="88" />

# Lipi — Offline Indian Language Localization & Translation Plugin for Figma

**One design, every script.** *Made with ♥ by Pixel Culture.*

An **offline-first Figma localization & i18n plugin** that duplicates your English UI frames and translates them into **Malayalam, Hindi, Tamil, Telugu, Kannada, Bengali, and Marathi**—with natural product phrasing, master text-style inheritance, regional names & addresses, Indian currency grouping, and Auto-Layout stress testing.

![Offline First](https://img.shields.io/badge/Offline-Zero_Network_Access-2E7D4F?style=flat-square)
![Indian Languages](https://img.shields.io/badge/Languages-7_Indian_Scripts-F6C13D?style=flat-square&labelColor=1A161F)
![Phrasebook](https://img.shields.io/badge/Phrasebook-1%2C029%2B_UI_Strings-B31217?style=flat-square)
![Figma API](https://img.shields.io/badge/Figma_API-Dynamic_Page-1A161F?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-5BAF4A?style=flat-square)

[Features](#-features) · [Screenshots](#-screenshots) · [Supported Languages](#-supported-indian-languages) · [Getting Started](#-getting-started) · [How It Works](#-how-it-works) · [Project Structure](#-project-structure) · [Development](#-development) · [Contributing](#-contributing)

<br />

<img src="assets/screenshots/showcase.png" alt="Lipi Figma localization plugin UI showing Malayalam console, Tamil stress-test mode, and translation audit report" width="100%" />

</div>

---

## Overview

Most mobile and web products in India are designed in English first—then teams scramble to verify how screens look and fit in **Malayalam (`ml`)**, **Hindi (`hi`)**, **Tamil (`ta`)**, **Telugu (`te`)**, **Kannada (`kn`)**, **Bengali (`bn`)**, or **Marathi (`mr`)**.

**Lipi** solves Indian-language **UI localization**, **i18n QA**, and **pseudo-localization stress testing** directly inside Figma:

- Select one or more English frames and duplicate them into a dedicated translated section (e.g. `Home / Malayalam`) while keeping every original frame untouched.
- Inherit typography, font family, font weight, font size, fills, decoration, letter-spacing, and inline/multi-line span formatting from your master frames.
- Run **100% offline inside Figma** (`"networkAccess": { "allowedDomains": ["none"] }`)—nothing leaves your design file.

---

## Features

- **Duplicate & Translate Workflow:** Clones selected Figma frames into a side-by-side section for the chosen script, leaving originals intact. Also supports **In-place** translation and one-click **Restore**.
- **Master Text-Style Inheritance:** Snapshots per-range font styles (`fontName`, `fontSize`, `fills`, `lineHeight`, `letterSpacing`, `textCase`, `textDecoration`) across multiline blocks, `Label: Value` rows, and inline emphasis spans so translated copies match your design tokens.
- **1,029+ Hand-Crafted Indian UI Phrases (21 Categories):** Written the way real Indian apps speak across `navigation`, `actions`, `commerce`, `food`, `payments`, `banking`, `travel`, `grocery`, `health`, `education`, `entertainment`, `social`, `onboarding`, `orders`, `profile`, `search`, `errors`, `offers`, `time`, `forms`, and `system`—keeping natural loanwords like `OTP`, `UPI`, `Cart`, `Offer`, and `Delivery`.
- **Smart Person-Name vs. UI-Heading Detection:** Distinguishes person names and avatar initials (including layers inside `Profile` or `Info` frames) from UI headings like `Recommended Courses`, `Activity`, `Chatbot`, `Create an account`, or `Sign In`, preventing random name substitutions on product copy.
- **Authentic Regional Locale Data (Seeded & Length-Matched):** Swaps names, house/flat numbers, streets, real localities, cities, states, valid PIN codes, phone numbers, and UPI IDs per language—matched to approximate original string length and seeded (`#42 ↻`) for deterministic team QA.
- **Indian Currency & Dynamic Patterns:** Formats prices using Indian lakh/crore grouping (`₹1,29,999`) and translates dynamic patterns like `50% off`, `Delivery in 30 mins`, `12 Courses`, `85% Complete`, `Step 1 of 3`, `Rating 4.5 out of 5`, compound `/` & `&` rows, and multi-line wrapped copy.
- **Manual Layer Tagging & Frame Mapping (`Map` Tab):** Select any layer on the Figma canvas to explicitly lock its type (`Name`, `First name`, `Initials`, `Address`, `PIN code`, `Phone`, `UPI ID`, `Price`, `UI / Sentence`, or `Keep as is`) stored directly on the Figma node, or pair existing Master → Target frames.
- **Custom Offline Phrase Library (`Lib` Tab):** Save brand-specific phrases locally via `figma.clientStorage` so your custom translations override built-in entries across all files without any server connection.
- **Auto-Layout Audit & Interactive Report (`Log` Tab):** Flags fixed-width or non-Auto-Layout frames (`Snug layers`), highlights `Needs Review` copy with inline tagging/save-to-library actions, and tracks overflow risks.
- **Stress Test Mode (`Stress!` Toggle):** Pushes copy to longer realistic regional strings to expose text truncation and layout breaks before engineering handoff.

---

## Screenshots

<table align="center">
  <tr>
    <td align="center" width="50%">
      <img src="assets/screenshots/01-translate-console.png" alt="Lipi Figma plugin Translate console in Malayalam mode with live preview and language selector grid" width="320" /><br />
      <sub><b>Translate Console:</b> Live script preview, 7 Indian script keycaps, and Auto-Layout accuracy tip.</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/screenshots/02-tamil-stress-mode.png" alt="Lipi Figma plugin Stress Test mode in Tamil red console theme with yellow star button" width="320" /><br />
      <sub><b>Stress Test &amp; Adaptive Theme:</b> Tamil red console with yellow <code>★</code> button and realistic long-string testing.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="assets/screenshots/03-manual-mapping.png" alt="Lipi Figma plugin Layer and Frame Map tab showing manual layer type overrides and master-target frame pairs" width="320" /><br />
      <sub><b>Layer &amp; Frame Map:</b> Lock layer semantic types on Figma nodes and pair Master → Target frames.</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/screenshots/04-translation-report.png" alt="Lipi Figma plugin Log report showing translation counts, Auto-Layout snug-layer audit, and inline phrase saving" width="320" /><br />
      <sub><b>Translation Log &amp; Audit:</b> Interactive layer counts, snug-layer checkup, and inline save to offline library.</sub>
    </td>
  </tr>
</table>

---

## Supported Indian Languages

| Code | Language | Native Script | Sample Cities &amp; Localities | Regional Datasets |
| :--- | :--- | :--- | :--- | :--- |
| `ml` | **Malayalam** | മലയാളം | Kochi (Kakkanad, Edappally), Thiruvananthapuram (Pattom), Kozhikode | 14 names · 6 cities · valid KL PINs |
| `hi` | **Hindi** | हिन्दी | New Delhi, Jaipur, Lucknow, Bhopal, Indore, Patna | 14 names · 6 cities · valid IN PINs |
| `ta` | **Tamil** | தமிழ் | Chennai (Anna Nagar, Velachery, T Nagar), Coimbatore, Madurai | 14 names · 6 cities · valid TN PINs |
| `te` | **Telugu** | తెలుగు | Hyderabad (Madhapur, Jubilee Hills), Visakhapatnam, Vijayawada | 14 names · 6 cities · valid TS/AP PINs |
| `kn` | **Kannada** | ಕನ್ನಡ | Bengaluru (Indiranagar, Koramangala, Jayanagar), Mysuru, Mangaluru | 14 names · 6 cities · valid KA PINs |
| `bn` | **Bengali** | বাংলা | Kolkata (Salt Lake, Park Street), Howrah, Siliguri | 14 names · 6 cities · valid WB PINs |
| `mr` | **Marathi** | मराठी | Pune (Koregaon Park, Hinjewadi, Baner), Mumbai, Nashik | 14 names · 6 cities · valid MH PINs |

> Want Gujarati, Odia, Punjabi, Assamese, or Urdu next? Open a **[Phrasebook or Language Request](.github/ISSUE_TEMPLATE/language_or_phrase_request.md)**.

---

## Getting Started

### Prerequisites

- [**Node.js**](https://nodejs.org/) v20+ (LTS recommended)
- [**Figma Desktop App**](https://www.figma.com/downloads/) *(required for loading local development plugins via `manifest.json`; Figma Web does not support local manifest imports)*

### Local Installation

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/pixel-culture/lipi-figma.git
   cd lipi-figma
   npm install
   ```

2. **Build the plugin bundle:**
   ```bash
   npm run build
   ```
   This compiles `src/code.ts` and `src/ui.html` into `dist/gamepad-code.js` and `dist/gamepad-ui.html`.

3. **Import into Figma Desktop App:**
   - Open any design file in the **Figma Desktop App**.
   - Open the menu **Plugins → Development → Import plugin from manifest...**
   - Select the [`manifest.json`](manifest.json) file in the **root directory** of this repository.

---

## How It Works

1. **Select Frames:** Highlight the English frames you want to localize on the Figma canvas (enable Auto-Layout on frames and label name/address layers clearly for best accuracy).
2. **Choose Language & Mode:** Pick any of the 7 Indian scripts on the console grid. Toggle **Normal** (realistic copy) or **Stress!** (max-length layout testing) and optionally shuffle the deterministic seed (`#42 ↻`).
3. **Run Translation:** Click **Translate to \<Language\>** to generate a cloned section next to your originals, or use **In-place** / **Restore** for quick single-frame checks.
4. **Refine & Reuse:** Inspect the **Log** tab for any `Needs Review` strings or fixed-width `Snug` layers, tag layers in **Map**, or save custom brand terminology in **Lib**.

---

## Project Structure

```text
lipi-figma/
├── .github/
│   └── ISSUE_TEMPLATE/
│       ├── bug_report.md
│       └── language_or_phrase_request.md
├── assets/
│   ├── cover-1920x1080.png         # Figma Community cover banner
│   ├── icon-128.png                # 128×128 Figma plugin icon
│   ├── mascot/                     # Lipi mascot spec, character sheet & PNG variants
│   └── screenshots/                # README UI screenshots & showcase banner
├── scripts/
│   ├── build-lib.mjs               # Builds ESM lib bundle for unit tests
│   └── build.mjs                   # esbuild Figma plugin bundler -> dist/
├── src/
│   ├── code.ts                     # Figma main-thread sandbox (cloning, styles, storage, layout audit)
│   ├── ui.html                     # Gamepad plugin UI (420×660 iframe, zero external requests)
│   └── lib/                        # Pure TypeScript localization engine (zero Figma dependency)
│       ├── datasets.ts             # 7-language labels, names, cities, PINs, sentences
│       ├── format.ts               # Indian lakh/crore number, phone, PIN & UPI formatting
│       ├── index.ts                # Public library exports
│       ├── mapping.ts              # Master→target node matching & multi-style span builder
│       ├── names.ts                # Conservative person-name & avatar-initials detection
│       ├── overflow.ts             # Snug-box & text overflow heuristic estimator
│       ├── phrasebook.ts           # 1,029+ curated UI phrases across 21 categories
│       ├── picker.ts               # Deterministic seeded content & classification helpers
│       └── translate.ts            # Pattern engine, multiline/prefix rules & local overrides
├── test/
│   └── lib.test.mjs                # 40 automated unit tests (node --test)
├── CONTRIBUTING.md
├── LICENSE
├── manifest.json                   # Figma plugin manifest (dynamic-page, offline)
├── package.json
└── tsconfig.json
```

---

## Development

```bash
npm install          # Install dev dependencies (esbuild, typescript, @figma/plugin-typings)
npm test             # Build test bundle and run all 40 unit tests via node --test
npm run typecheck    # Run strict TypeScript checking (tsc --noEmit)
npm run build        # Clean and bundle dist/gamepad-code.js & dist/gamepad-ui.html
npm run clean        # Remove dist/ build artifacts
```

Because the core engine under [`src/lib/`](src/lib) has zero runtime dependency on the Figma Plugin API, phrasebook updates, pattern rules, name classification, and master-style span mapping can all be unit-tested offline in milliseconds.

---

## Manifest & Privacy (`manifest.json`)

Lipi is engineered to be **strictly offline and privacy-preserving**:

```json
{
  "name": "Lipi by Pixel Culture",
  "id": "lipi-gamepad-dev",
  "api": "1.0.0",
  "main": "dist/gamepad-code.js",
  "ui": "dist/gamepad-ui.html",
  "editorType": ["figma"],
  "documentAccess": "dynamic-page",
  "networkAccess": {
    "allowedDomains": ["none"]
  }
}
```

- **`networkAccess.allowedDomains: ["none"]`** guarantees no text, frame metadata, or user data ever leaves your Figma workspace.
- **`documentAccess: "dynamic-page"`** loads fonts and reads/updates frames asynchronously using Figma's current dynamic page loading standard.

---

## Roadmap

- [ ] Additional Indian scripts: Gujarati, Punjabi, Odia, Assamese, Urdu
- [ ] Mixed English + regional script ("Hinglish / Manglish") mode
- [ ] Per-frame localization readiness score in the Log report
- [ ] Optional bring-your-own-API-key mode for long-form marketing copy
- [ ] Figma Community public release

---

## Contributing

Contributions—especially **native speaker phrasebook refinements**—are warmly welcomed! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines and test instructions.

## License

Licensed under the [MIT License](LICENSE).

Built with ♥ by [Anandhu Krishna (akito)](https://github.com/not-krishna) at **Pixel Culture**.
