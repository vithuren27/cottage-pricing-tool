# Cottage Pricing

**Price every homemade product for profit, then check where and how you're allowed to sell it.**

For home bakers and small makers of jams, preserves, candy and baked goods who sell at markets, online or from home. The first version covers Ontario.

## What it does

| Feature | Where |
| --- | --- |
| **Recipe costing.** Ingredients (bought in one unit, used in another), packaging, labour and overhead add up to a cost per unit. A target margin gives a suggested price, rounded up to the nearest $0.25. | `src/domain/costing.ts` |
| **Lower-risk check.** Each product is lower-risk or not. Anything that needs refrigeration or temperature control is blocked from home sales. | `src/domain/risk.ts` |
| **Sales channel check.** For the selected province: from home, online, farmers' market, special event. Each result links to the rules behind it. A channel no rule covers shows "No rule found", never "Allowed". | `src/domain/rules/engine.ts` |
| **Volume tracking.** Kg per month for each product and in total, measured against Quebec's 100 kg monthly cap. | `src/domain/volume.ts` |
| **Label builder.** Product name, ingredients (heaviest first), bilingual allergen statement, net quantity, business name and address. English first, or French first for Quebec. Prints a 4-inch label. | `src/domain/labels.ts` |
| **Rules library.** Every rule has its jurisdiction, source and last-checked date. | `src/domain/rules/library.ts` |

This app is **not legal advice or food-safety certification**. Every channel result and the rules page tell users to confirm with their local public health unit.

## Pricing model

* **Free:** up to 3 products, full costing, risk and channel checks, labels with a small footer.
* **Province unlock: $19 CAD, one-time, per province.** Adds unlimited products, CSV export, price simulations and labels without the footer.

Values are in `src/domain/plan.ts`.

### How payment works (no server needed)

License keys are signed offline with Ed25519. The app holds only the public key, so it can check a key but can't create one.

1. Generate a key pair once:

   ```bash
   node scripts/license.mjs keygen
   ```

   Put `VITE_LICENSE_PUBLIC_KEY` in `.env` (see `.env.example`). Keep `LICENSE_PRIVATE_KEY` in a password manager. **Never commit it.**
2. Create a payment link (for example a Stripe Payment Link) and set `VITE_CHECKOUT_URL`. The app appends `client_reference_id=<province>`, so you can see which province was bought.
3. When an order comes in, issue a key and email it to the buyer:

   ```bash
   LICENSE_PRIVATE_KEY=... node scripts/license.mjs issue ON order-1234
   ```

4. The buyer pastes the key on the Pricing page.

To automate step 3 later, have a Stripe webhook run the same signing code. Keys are checked in the browser, so a determined user could patch the app to skip the check. That's an acceptable trade-off for a $19 one-time purchase; move the check to a server if it ever matters.

## Build order

1. **Ontario**: live.
2. **Alberta**: next, since its official rules are the most permissive. Draft rules are in the library.
3. **Quebec**: volume cap and French-first labels are already built and tested. The rules are drafts.
4. **BC**: last. Its sources conflict, so every result needs health authority confirmation.

Provinces that aren't live are disabled in the selector. Add `?preview` to the URL to try them, for example `http://localhost:5173/?preview`.

To take a province live, confirm its rules (below) and set `status: 'live'` in `PROVINCES`.

## Verifying rules: do this before launch

**Every rule currently has `lastChecked: null`, and the app shows each one as "Needs verification".** The summaries reflect the general shape of each regulation, but nobody has yet checked them against the official text. (The official sites weren't reachable when this was built.)

For each rule in `src/domain/rules/library.ts`:

1. Open `source.url` and confirm that `summary`, `condition`, `channels` and `outcome` match the text. Some Alberta and BC sources have `url: null`; find and add the right page.
2. Set `lastChecked` to today's date (`'2027-01-15'`). The badge then reads "Last checked 2027-01-15".
3. Run `npm test`.

## Develop

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

The app is React, TypeScript and Vite. All data is saved in the browser (`localStorage`), so there's no backend to run. `npm run build` outputs a static site in `dist/` that you can host anywhere (Netlify, Cloudflare Pages, GitHub Pages).

```
src/
  domain/          pure logic, fully unit-tested
    costing.ts     cost roll-up, margin pricing, price simulation
    risk.ts        lower-risk questions and verdict
    rules/         rules library, types and channel engine
    volume.ts      kg per month and monthly cap
    labels.ts      bilingual labels and allergen suggestions
    license.ts     license key verification
    plan.ts        free-tier limits and prices
    csv.ts         CSV export
  ui/              React screens
scripts/license.mjs  seller-side key generation and issuing
```
