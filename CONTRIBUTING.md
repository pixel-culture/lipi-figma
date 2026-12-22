# Contributing to Lipi

Thank you for helping make Indian-language UI localization in Figma accurate, natural, and respectful of real product copy.

## Best Ways to Contribute

1. **Native phrasing improvements (`src/lib/phrasebook.ts`)**:
   Real Indian apps keep loanwords users expect (`OTP`, `UPI`, `Cart`, `Offer`, `Delivery`, `Recharge`) instead of stiff textbook translations. If a phrase sounds unnatural, submit a PR updating its row in `ROWS` inside `src/lib/phrasebook.ts`.
2. **Regional datasets (`src/lib/datasets.ts`)**:
   Suggest authentic names, cities, localities, or PIN ranges for the 7 supported languages.
3. **Pattern rules & layout diagnostics (`src/lib/translate.ts`, `src/lib/names.ts`)**:
   Help handle more dynamic product copy patterns without false positives on UI headings.

## Local Development Setup

**Prerequisites:** Node.js 20+ (22 LTS recommended) and the **Figma Desktop App** (browser Figma cannot import local `manifest.json` dev plugins).

```bash
git clone https://github.com/pixel-culture/lipi-figma.git
cd lipi-figma
npm install
npm test
npm run typecheck
npm run build
```

Then in the **Figma Desktop App**, go to **Plugins → Development → Import plugin from manifest...** and select the root `manifest.json`.

## Pull Request Checklist

- [ ] `npm test` passes (all unit tests in `test/lib.test.mjs`)
- [ ] `npm run typecheck` passes (`tsc --noEmit`)
- [ ] `npm run build` succeeds and produces `dist/gamepad-code.js` and `dist/gamepad-ui.html`
- [ ] No external network calls added (`networkAccess.allowedDomains` stays `["none"]`)
