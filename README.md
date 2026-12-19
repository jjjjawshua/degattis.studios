# degattis studios

Site for **degattis studios**, a studio making metal objects with one cobalt part.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/
npm run preview   # serve the built site
```

The build is a plain static site (`base: './'`). It is live at **https://degattisstudios.com**: every push to `main` runs `.github/workflows/pages.yml`, which builds `dist/` and publishes it to GitHub Pages. `public/CNAME` keeps the custom domain. The previous site is kept on the `legacy-site` branch.

## What's here

| Page | Hash | What it does |
| --- | --- | --- |
| Home | `#` | A drawing made of characters, a different one each day of the week in New York (`src/art/week.js`); drag to turn it, and add `?day=friday` to the address to see another day. The date and New York time sit at the bottom right of every page (`src/clock.js`) |
| Info | `#info` | Who the studio is, Instagram and Spotify |
| Shop | `#shop` | Every piece with name and price; says "coming soon." while `SHOP_OPEN` is `false` in `src/data.js`, as it is now |
| Product | `#product-<id>` | Six views, size, add to cart, details; sends visitors back to the shop while it is coming soon |
| Terms | `#terms`, `#privacy` | Draft terms, shipping, returns and privacy on one page |
| Cart | `#cart` | Quantities and subtotal; the list shows the count |
| Contact | `#contact` | Email plus a contact form |

The site is white with one small typeface (Kode Mono). The logo (`public/logo.svg`) and list sit top left, the cart top right and the newsletter bottom left. Links are grey capitals in square brackets, black when hovered or current, and the pointer becomes a + over anything clickable. Images start at the 25% line and text at the 50% line. On phones the list sits above the content and the newsletter below it.

While `CLOSED` is `true` in `src/data.js`, visitors get a plain white page with a padlock turning in 0s and 1s (`src/art/lock.js`) above the sign-up, and only the terms open. The owner password (`PREVIEW_HASH`) opens the full site in that browser.

Two studio tools ship as standalone pages in `public/tools/`: the visual direction board and the Radio cover generator.

## Code

```
index.html          markup for every page (hash-routed)
src/main.js         entry: styles + app
src/styles.css      all styles; tokens at the top
src/app.js          router, home, work, shop, product, cart, sign-ups, preview password
src/data.js         catalogue (PRODUCTS), outside LINKS, CLOSED, MAILCHIMP; journal POSTS are kept but not shown
src/viewer.js       one shared three.js renderer: product models, finishes, snapshots
src/art/            the home page drawings: week.js (which day shows what), drawing.js (points to characters), shape.js (building shapes), one file per drawing
src/clock.js        the date and time (Eastern)
src/spectral.js     drawing helpers used by the viewer
```

**Add a product:** add an entry to `PRODUCTS` in `src/data.js`. Give it a `build` (`plate`, `band`, `tray`, `dish` or `rod` with sizes) to get a 3D model without writing geometry, or add a bespoke builder to `B` in `src/viewer.js`.

three.js is pinned to `0.128.0`, the version the models and materials were tuned on.

## Not connected yet

- **Checkout.** The cart works and is saved in the browser; checkout shows a message. Next step: Shopify Storefront API or Stripe Checkout.
- **Contact form.** It validates but sends nothing; people can email `hello@degattisstudios.com`, which Squarespace forwards to the owner.
- **Product photos and specs.** Images are 3D renders; names, prices and specs are concepts.
