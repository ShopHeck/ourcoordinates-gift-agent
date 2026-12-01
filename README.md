# OurCoordinates Gift Agent

**Live demo:** https://ourcoordinates-gift-agent.netlify.app/

Tell it about a place that matters (where you met, got engaged, grew up), and an AI agent turns it into engraved coordinate jewelry: it finds the real place, has you confirm it on a map, fits the coordinates to the piece's engraving limits, shows a live preview in the metal you pick, and hands you off to checkout on [OurCoordinates](https://ourcoordinates.com), a real Shopify jewelry store.

Built for **Kiroween 2026** (Frankenstein category) with [Kiro](https://kiro.dev).

## Why Frankenstein
Five parts that were never meant to work together, stitched into one creature:
1. **Claude** (Anthropic API, tool calling) as the brain
2. **OpenStreetMap Nominatim / Google Places** for geocoding
3. **Leaflet** maps with draggable pins for confirmation
4. A **property-tested engraving engine** that fits coordinates to each product's line and character limits
5. **Shopify** cart handoff with the exact coordinates attached as line-item properties

## How it works
```
DESCRIBE → CANDIDATES → CONFIRMED → PRODUCT → PREVIEW → CHECKOUT
```
- The agent can only call `geocode_place` until the customer taps **Confirm** on a map pin. `fit_engraving` and `render_preview` are locked until then, and only the UI (never the model) can set a place as confirmed. The model never states coordinates itself.
- `fit_engraving` steps precision down (6 → 4 decimals, or 2 → 1 decimal-second in DMS) until the text fits, then reports the accuracy loss in meters, e.g. "accurate to about 11 m".
- Previews are SVG renders per product: ring text wraps the band in a 3/4 view, the dog tag is portrait with stacked lines, and the metal follows the selected variant (silver, gold, rose gold, black).
- Checkout posts to `ourcoordinates.com/cart/add` with the variant and engraving, plus `_Exact Decimal Coordinates`, `_Place Searched` and `_Verify on Map` for the workshop.

## Kiro
Everything lives in [`/.kiro`](.kiro):
- **Specs** (`specs/gift-agent/`): EARS-style requirements (R1-R6), a design doc with the state machine and tool contracts, and the task list Kiro worked through.
- **Steering** (`steering/`): product voice, tech stack rules, and repo structure.
- **Hooks** (`hooks/`):
  - `engraving-tests`: on save in `lib/engraving/`, runs the fast-check property tests and fixes failures
  - `geo-tests`: on save in `lib/geo/`, runs geocoding tests
  - `spec-tasks-sync`: when requirements or design change, updates `tasks.md` to match

## Run locally
```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY
npm run dev                   # http://localhost:3000
npm test                      # unit + property tests (Vitest + fast-check)
```
Without `GOOGLE_MAPS_API_KEY`, place search falls back to OpenStreetMap Nominatim.

## Stack
Next.js 16, React 19, TypeScript, Vitest, fast-check, Leaflet, Claude via the Anthropic API. Hosted on Netlify.

## License
MIT
