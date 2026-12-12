# Zazi-Modelos (catalog: ZAZI's own models)

Store: https://zazi-pe.github.io/Zazi-Modelos/ · Admin: https://zazi-pe.github.io/Zazi-Modelos/admin.html
This site: categories sandalias / botas / botines / zapatillas / zapatos, no product descriptions, category chips as the main filter, cart key `zazi-propios-carrito-v1`.

## Start of every session
1. Run `git pull` first. Stefano edits the catalog from `admin.html`, which commits straight to `main`, so the remote is often ahead.
2. Before any non-trivial task, read `docs/handoff.md`. It has the full background, decisions, the Shopify connection and history. The code is the ground truth; if the handoff and the code disagree, trust the code, tell Stefano, and fix the handoff.

## Business context
- ZAZI is a shoe store in Lima, Peru (SP SHOP S.A.C.). Stefano is a backend developer who works there; his mother heads the business, so he doesn't control every decision.
- Customers browse a static catalog, add to a cart saved in the browser, and check out via a pre-filled WhatsApp message (payment: Yape or cash).
- Two catalog repos share the same code: `Zazi` (branded sneakers: Anda, You, I-RUN) and `Zazi-Modelos` (ZAZI's own models: sandalias, botas, botines, zapatillas, zapatos). Both are local siblings in `~/ClaudeCode/Zazi-pe/`, next to the other ZAZI projects (each with its own `CLAUDE.md` and handoff; handoff section 11 has the logistics): `Etiquetas` (labels), `zazi-app` (the ZAZI app, ZAZI POS: our own point of sale and platform, repo `zazi-app`; its sales change Shopify's stock; its Nuevos modelos creates models in Shopify and fills `pendientes.json`; product photos are set there; Recuento is built there) and `Ads` (Meta ads).
- Both catalogs are in maintenance (not sent to customers yet), so temporary breakage during work is acceptable.
- Inventory lives in **Shopify** (moved from Bsale in Nov 2026; one Shopify product = one model with all its colors, variants = color + size). Catalog products linked with a `shopify` field get price, sizes and sold-out sizes live from Shopify (`shopify.js`); everything else stays in `productos.json`. Every catalog product is connected (Dec 8, I-RUN included).

## How Stefano works
- He writes in English. All site and admin copy is Spanish (Peru). Code identifiers and comments are in Spanish.
- Plan before building anything big: propose steps and ask the questions that matter first. Small changes can be committed and pushed directly; he tests afterwards.
- Don't add things he didn't ask for. Mention optional ideas; don't build them. Reuse existing code and design rather than reinventing.
- He tests on iPhone (Brave/Safari) and MacBook (Chrome). End changes with a short test checklist.
- **Showcases / comparisons:** only when he asks for a showcase or a comparison (not when he asks to push changes), build the local side-by-side phone showcase (Today vs Proposal, each change switchable) described in the handoff, section 7. Never in the repos, never published; delete it when he's done.
- Ideas he already rejected (don't bring back): blurred sold-out sizes (use grey strike-through), photo thumbnails as color swatches, color-name lists for parsing, store or contact data inside product data files, hiding the filter row when there's only one category, strong token permissions.

## Critical rules
- **`index.html`, `admin.html`, `validar.js`, `shopify.js`, `.github/workflows/publicar.yml` and `ESTRUCTURA.md` must stay byte-identical in `Zazi` and `Zazi-Modelos`.** Any change to one goes to both (sibling folder `../Zazi-Modelos` or `../Zazi`), committed and pushed in both. Verify with `cmp` before pushing. Site differences belong in the `SITIOS` object in `index.html`, never in diverging files.
- **`docs/handoff.md` is the same document in both repos.** When you update it, copy it to the sibling repo and commit and push both.
- `productos.json` is written by the admin: one product per line (one per color), fixed key order (`id, shopify, filtro, linea, nombre, modelo, estilo, genero, pequeno, color, colores, precio, oferta, tallas, agotadas, estado, nuevo, creado, foto, descripcion`). Don't hand-edit it unless asked; if you must, keep that exact format.
- `pendientes.json` (written by ZAZI POS's Nuevos modelos, one product per line like `productos.json`) holds products waiting for swatch review. The store and `validar.js` ignore it; the admin shows them in "Pendientes de publicar" and publishes them (Shopify photo and swatch required) in one commit.
- **One card per model:** the store groups colors by `filtro` + `modelo` at display time; never merge colors in the data (ids, Shopify links, carts and `#p<id>` links depend on one entry per color). `estilo` and `genero` are model-level (the admin copies them to every color). **Customers see `nombre` ("Nombre completo", Stefano, Nov 27)** on cards, product view, cart and WhatsApp order; `modelo` only groups colors and names the model in model-level text (size note). The admin generates `nombre` once, when the product appears (new or from pendientes): Línea (the brand, Zazi only; skipped if the model already contains it) + Modelo + Color. After saving it never changes on its own, even if Modelo or Color change; whatever is typed there is what the store shows. Our model names stay (Stefano rejected customer-facing renames like "Running Malla Degradé").
- The line/category chips (brands in Zazi) stay as the main filter row; Mujer / Hombre and Estilo live in the "Filtros" panel.
- `genero` (`mujer`/`hombre`/`unisex`) is required once any product in a catalog has it (validator error; both catalogs have it); a missing `estilo` only warns.
- **Model naming order (Stefano, Nov 26):** full name = Línea (the brand) + Modelo + Color (e.g. "I-RUN Horizon 354 Negro"; Nov 27, replaces the Nov 26 order that included Estilo); never the gender (it's only a filter tag; `unisex` counts for Mujer and Hombre). Shopify's product name and the catalog `modelo` are the short form Marca + Nombre (if any) + Código ("Anda D268"). The full name is what customers see (see One card per model).
- **Sold out = hidden (Stefano, Dec 9):** a color with no stock (every size sold out in Shopify, or marked "Agotado") is not shown in the store (no swatch, photo or product-view option); a model with every color sold out leaves the catalog. They come back by themselves with stock. Old `#p<id>` links open the same model on a color with stock, or just the catalog. The admin lists them in "Agotados" (grouped by model, no timer); removing them for good is a person's call ("Eliminar producto"). Bringing a removed product back is pending (to be done from ZAZI POS).
- The product view never preselects a size (except "Talla única"): the button reads "Elige tu talla" until the customer picks one.
- **Checkout never blocks a sale (Stefano, Nov 26):** empty important fields are only marked in red; nothing is `required`. The Yape QR stays visible.
- Size guide: 35 = 21.5 cm, +1 cm per size; a model with `pequeno: true` (admin checkbox "Modelo pequeño") shifts 1 cm down (40 = 25.5 cm).
- **Discounts (Stefano, Dec 12):** set only in the admin ("Descuento": a % or the new price; a % rounds the price up to the whole sol), stored as `oferta` (the discounted price) in `productos.json`. Catalog only, mainly for appearances: Shopify and ZAZI POS keep their price. Applied to every color of the model by default, with a checkbox to change one color. Shown Fashion Nova style: red price, grey struck-through old price, red "-N%" on the photo; the cart and WhatsApp order use the discounted price.
- **The admin stays simple (Stefano, Dec 12):** organized by tasks (Por publicar, Agotados folded, Catálogo with one row per model); the editor shows the everyday fields first (swatch, discount, name, style, para, description) and the rest in "Más opciones". Don't bring back always-visible help paragraphs.
- Payment copy is "Yape, Plin o en efectivo" everywhere (checkout option "Yape o Plin"). Don't mention transferencia unless checkout offers it.
- Store and contact data stay in `index.html` (`TIENDA`), never in `productos.json`. The Shopify store address lives in `shopify.js` (shared by store and admin).
- `shopify.js` reads Shopify's public Storefront API **without a token** (it works because the Online Store is open). Products must be published to the Online Store to be visible there; that's the Shopify setting to check if a linked product stops updating.
- **Stock lock (Stefano's rule):** the store draws at once with the saved data, but a connected product can't be chosen, added or sent until Shopify answers ("Verificando stock…"). Failed requests are retried (after 1 s and 3 s); if Shopify still fails, buying unlocks with the saved data, the product view shows the soft note "Te confirmamos la talla por WhatsApp al recibir tu pedido." and the store keeps retrying (every 20 s, on returning to the tab, on reconnecting), removing the note once Shopify answers. A tab reopened after 2+ min re-reads stock with a brief "Verificando stock…". Customers reuse old tabs and never reload, so the store must recover on its own (Stefano, Dec 8). Keep this when touching the store.
- **Photos live in Shopify (Stefano, Dec 8):** one per color, on that color's variants, set only in ZAZI POS (Nuevos modelos, or Productos → the model → Fotos to add or replace). `foto` in `productos.json` is the Shopify CDN address; the admin fills and refreshes it on publish and never uploads, crops or deletes photos. The store asks Shopify's CDN for the width it needs (`&width=400/800/1200/1600`; WebP/AVIF automatic) and `shopify.js` swaps in the color's current photo. No `fotos-web/` WebP copies anymore. A product must be connected to Shopify to have a photo.
- Run `node validar.js` before every commit. Errors block the deploy.
- There is no `fotos/` folder anymore (deleted Dec 8 after the move; files in Git history). Upload original photos in ZAZI POS, never small copies: Shopify makes every size from the original.
- Never write tokens, keys or passwords into any file. The repos are public.
- **Sign-in (Stefano, Dec 2):** ZAZI is focusing on Cloudflare Access (per-person email code) for tools that change data. The admin's per-device GitHub token stays as is unless he asks; don't add new shared keys.

## Deploy and testing
- A push to `main` runs `.github/workflows/publicar.yml` (validate, then GitHub Pages). The site updates in about 1–2 minutes; if validation fails, the last good version stays online.
- Local test: from `~/ClaudeCode/Zazi-pe/` run `python3 -m http.server` and open `/Zazi/` or `/Zazi-Modelos/` (site detection uses the first path segment; `?sitio=zazi-modelos` overrides it).
- Admin changes can be tested with a mocked GitHub API (method in the handoff, section 7): Playwright, or a test copy of `admin.html` with a fake `fetch` injected, served from the scratchpad under a `/Zazi/` path and opened in the browser pane. Shopify reads can hit the real store (read-only, public).

## Updating the handoff (when and how)
**When:** update the handoff as soon as Stefano says anything like "I'll migrate to another chat", "moving to a new session", "let's wrap up", "update the handoff" or "handoff". Do it right away as the last task of the session, without asking for confirmation. Also do it after a big milestone is finished and pushed. If the conversation is getting long, suggest it to him.

**How:**
0. `docs/handoff.md` is the only handoff document. Never create extra handoff or "new chat" files; put everything in that one file so old and new versions can't contradict each other.
1. Edit the existing sections of `docs/handoff.md` (current state, decisions, next steps, open questions) so the document describes the project as it is now. Don't just append a session log, and remove anything that is no longer true.
2. Update the "last updated" date in the title.
3. Move any new permanent rule into this `CLAUDE.md` as well.
4. Never write secret values (tokens, keys, passwords).
5. If something changed that other ZAZI projects need to know, add one or two lines to their handoff's "Other ZAZI projects" section (logistics only).
6. Commit with a descriptive message and push (both repos for the handoff).
7. Tell Stefano it's done, with a one-line summary of what changed, so he can start the next session.
