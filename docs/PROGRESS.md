# Saudagar Store: Build Progress

`[x]` done · `[ ]` not yet · ◐ = phase in progress

**Overall: phases 1–2 done, phase 3 next, 9 phases left (11 total; WhatsApp automation removed by owner)**

---

## Phase 1: Foundation ✅ (merged, PR #1)
- [x] TypeScript, lint, unit tests, browser tests
- [x] Supabase database (Mumbai region)
- [x] Roles: admin / customer
- [x] Profiles, address book, store settings
- [x] Row-level security on every table
- [x] Migration runner (blocks edited migrations)
- [x] Sign up (email + password only)
- [x] Login, forgot password, reset password
- [x] Account: personal details
- [x] Birthday (set once, locked)
- [x] Address book (one default)
- [x] Admin panel at /admin (guarded)
- [x] Admin: dashboard
- [x] Admin: settings page
- [x] Admin: media library (Supabase Storage uploads)
- [x] Image compression on upload
- [x] Real page URLs + old link redirects
- [x] 404 page
- [x] Removed: currency switcher
- [x] Removed: engraving
- [x] Removed: priority / special-pack delivery
- [x] Removed: unused components, mock data
- [x] Test admin login (test@gmail.com)

## Phase 2: Catalog ✅ (issue #2)
- [x] Categories (tree)
- [x] Collections (hero, video, old-link aliases)
- [x] Notes library + note families
- [x] Scent profile options (family, accords, concentration, intensity, longevity, sillage, season, day/night, occasion, gender)
- [x] Products + bottle sizes (ml variants)
- [x] Sample vials (5 ml) as stock items
- [x] Compliance fields (MRP, origin, manufacturer, HSN, GST…)
- [x] Story fields (perfumer, year, inspiration, how to wear)
- [x] Stock changes only with a reason, every change logged
- [x] Sold sizes hidden, never deleted
- [x] Sold products: archive only
- [x] Search (names, notes, families, collections)
- [x] Filters: AND across types, OR within a type
- [x] Similar scents ranking
- [x] Sample catalog: current 16 products moved into the database
- [x] Storefront reads products from the database
- [x] Shop / category / note / search pages
- [x] Filters saved in the URL
- [x] Product page: note pyramid, accords, profile, compliance, similar, recently viewed
- [x] Fake reviews removed ("No reviews yet")
- [x] Admin: products list
- [x] Admin: product editor
- [x] Admin: categories
- [x] Admin: collections
- [x] Admin: notes
- [x] Admin: scent profile options

## Phase 3: CMS (everything editable) ✅
- [x] Page builder (add / reorder / hide / duplicate / delete sections)
- [x] Every home section editable
- [x] Story page editable
- [x] New pages (landing pages, text pages)
- [x] Policy pages (shipping, returns, privacy, terms) — placeholder text to replace
- [x] Header, mega menu, mobile menu
- [x] Footer
- [x] Announcement bars (with dates)
- [x] Stories viewer content
- [x] Instagram reels content
- [x] Testimonials, FAQs
- [x] Theme colours + fonts
- [x] Brand: logo, socials, contact
- [x] Preloader on/off
- [x] SEO per page
- [x] Stockists / boutiques section (hidden until filled)
- [x] Search suggestions editable
- [x] Tests run at the end (owner: all testing after the last phase)

## Phase 4: Bag, samples, orders ✅
- [x] Bag saved to account
- [x] Server-side prices (quote)
- [x] Free 5 ml samples: earned per 50 ml
- [x] Sample picker in bag ("Surprise me")
- [x] Surprise samples weighted by vial stock
- [x] Free-shipping progress bar
- [x] Checkout: address → payment → review
- [x] Cash on delivery orders
- [x] Order success page
- [x] My orders + order details
- [x] Cancel order (while pending)
- [x] Admin: orders (live updates, status changes)
- [x] Admin: inventory (stock in/out with reasons, history)
- [x] Admin: free samples page
- [x] Invoice (GST) + packing slip print
- [x] Product editor: category first, then scent type, notes, details
- [x] "Offer as a free sample" switch per product
- [x] Copy details from another product
- [x] Own product-page sections per product + store defaults
- [x] "Shop all" buttons go where the admin chooses
- [x] New CMS sections start with sample content

## Phase 5: Coupons ✅
- [x] Coupon codes (percent / flat)
- [x] Limits, dates, min order, first order
- [x] Category scope + excluded products
- [x] Personal codes
- [x] "Apply coupon" sheet with best offers
- [x] Welcome offer on signup (code shown in account)
- [x] Birthday coupons (code shown in account)
- [x] Admin: coupons pages

## Phase 6: Online payments (Razorpay, off until keys) ✅
- [x] UPI / cards / netbanking / wallets (Razorpay checkout)
- [x] Payment verify + webhook
- [x] Auto refund if out of stock
- [x] Admin refunds
- [x] Stock, samples and coupon taken only when paid
- [x] Unpaid online orders cancelled after 24 h
- [x] "Pay now" on unpaid orders
- [ ] Owner: add Razorpay keys + webhook secret, then switch on in Settings

## Phase 7: Shipping ✅
- [x] Manual courier mode (enter tracking number)
- [x] India Post flow (prepaid until its COD is confirmed)
- [x] Delhivery (off until token; marked unverified)
- [x] Pincode check (product page + checkout)
- [x] Blocked and no-COD pincode lists
- [x] Auto status updates (webhook or 30-min poll)
- [x] Tracking link for customers
- [x] Admin: shipping settings + pincode test
- [x] Retry shipment on courier errors
- [ ] Owner: Delhivery token, pickup location, written OK for shipping perfume

## Phase 8: Returns and refunds ✅
- [x] Return request with photos (within the return window)
- [x] Approve / reject (message to customer)
- [x] Courier pickup, or customer posts it back with tracking
- [x] Restock or write off (logged)
- [x] Refund (Razorpay or UPI / bank) or ₹0 replacement order
- [x] Admin: returns, refunds pages

## Phase 9: Reviews and back-in-stock ✅
- [x] Verified-buyer reviews with photos
- [x] Longevity / sillage feedback
- [x] Admin approval (approve / hide / reject)
- [x] Ratings on products (approved only)
- [x] Helpful votes
- [x] Wishlist saved to account (merges on sign-in)
- [x] "Notify me when back" (request saved; shown in admin)

## Phase 10: Admin extras ✅
- [x] Dashboard chart + KPIs (7 / 30 / 90 days)
- [x] Top products, notes, cities, states
- [x] Warnings (checkout paused, sample list empty, GSTIN missing, courier errors)
- [x] Customers list + birthdays + CSV
- [x] Notifications bell (live)
- [x] Data export (CSV of every main table) + orders CSV

## Phase 11: Launch ✅
- [x] SEO tags, canonical, Open Graph, sitemap, product + breadcrumb + organisation schema
- [x] Google Analytics events (off until an ID is set)
- [x] Rate limits (orders, returns, reviews, notify-me, newsletter, votes)
- [x] Security review (RLS, definer functions, bundle has no secrets)
- [x] 360 px mobile pass (storefront + admin)
- [x] Vercel config (rewrites, caching, HSTS, CSP)
- [x] SETUP.md (keys, accounts, go-live checklist) + README
- [x] Full test pass: lint, typecheck, 219 unit, 11 SQL files, build, 31 browser tests

## Phase 12: Hardening, clearer errors, smoother admin ✅ (issue #22)
- [x] Coupons held from placement for online orders too (no stacking a one-use code on unpaid orders)
- [x] Payments: duplicate payments refunded, no second charge after an unconfirmed payment, capture race, refunds only for real refusals
- [x] Refund ledger: several partial refunds, never more than paid; Razorpay statuses read-only; automatic refund on cancel; Refunds due list
- [x] COD limits (largest COD order, open COD orders per customer); first-order offers checked by phone number
- [x] Function and table permissions locked down (test keeps it so); real-IP rate limits; storage listing closed
- [x] Advisors: per-row auth checks, duplicate policies and unindexed foreign keys fixed; pg_net moved
- [x] Auth: exact redirect URLs (no *.vercel.app wildcard), passwords need letters and numbers
- [x] Every error translated into plain sentences; no raw SQL on screen
- [x] Dashboard setup checklist; exports complete at any Max rows; customer GST invoice; admin button on the account page
- [x] Sign-out always works (offline or expired session) and clears cached data
- [x] Demo deployments hidden from search engines until `VITE_ALLOW_INDEXING=true`
- [x] docs/SUPABASE.md: every production setting
- [x] Full test pass: lint, typecheck, 236 unit, 12 SQL files, build, 31 browser tests

## Phase 13: Admin made easy ✅
- [x] Guide page (12 steps in the order to do them, with live progress) and "How this page works" on every page
- [x] One search for the whole admin (Ctrl+K): products, SKUs, orders, customers, categories, notes, scent options, collections, coupons, pages, admin pages
- [x] Searchable pickers instead of long radio/checkbox lists, with "+ Add" to create a missing category, collection or note in place
- [x] Product: one main category + any number of "Also list under" categories, both searchable
- [x] Menu reordered: Daily → Catalog setup (in order) → Marketing → Website → Settings; sidebar scrolls
- [x] Products page shows what to set up before the first product; editor warns about unsaved changes and jumps to the first error
- [x] Admin button only for admins (tested both ways)
- [x] Tests: 240 unit, 12 SQL files, 33 browser tests

## Phase 14: Bulk tools, dashboards, scrolling, pagination ✅ (PR #27)
- [x] Bulk order and product actions; spreadsheet prices/stock and product import
- [x] Dashboard views: Today, Orders pipeline, Payments & refunds, Stock & products
- [x] Native scrolling in the admin; pagination on every list and on the shop, notes and account orders

## Phase 15: Liquid stock, simpler product editor, invoice editor ✅
- [x] Perfume stock is the liquid (ml, L or tola); every bottle and free sample takes its ml; a size is sold out once less is left than it holds
- [x] Sets and accessories counted in pieces; switch per product
- [x] Stock history per product with totals for orders vs samples
- [x] Product editor: category → name → sizes & prices (SKU fills itself) → stock → photos → scent → notes; the rest folded under More details; Copy from… on every section
- [x] Store-wide label details (Settings → Product details) used by every product page
- [x] Phone pictures for every page, site-content, story, category and collection image
- [x] Invoice editor with live preview: every line on the invoice and packing slip
- [x] Readability: sentence-case labels and headings, darker text, visible scroll bars, clearer toggles
- [x] Tests: 263 unit, 14 SQL files, 33 browser tests

## Phase 16: Premium Gift Pack and suggested samples ✅
- [x] Gift pack page (/gift-pack): customers choose any 5 perfumes (repeats allowed), 20 ml each
- [x] Price: each perfume costs 66.67% of its 30 ml price, minus the pack discount; only perfumes with a 30 ml size can be chosen
- [x] Each pick is poured from that perfume's own stock; boxes aren't counted; cancelling or a returned pack puts it back
- [x] One free 10 ml sample per pack, chosen like "Surprise me", never one of the pack's perfumes
- [x] The pack's ml doesn't earn normal samples
- [x] "Try our Premium Gift Pack" card in the bag, hidden once a pack is in the bag
- [x] Free samples start filled with suggestions (chosen like "Surprise me"); customers can swap them by searching the sample list
- [x] Order page, invoice, packing slip and admin order list each pack's perfumes and its sample
- [x] Admin → Gift pack: every rule, word and picture editable, with a live price preview and warnings
- [x] Bag problems that don't belong to one line are now shown, so checkout is never blocked without a reason
- [x] Fixed: removing a sold size of a perfume no longer pours its liquid away
- [x] Tests: 284 unit, 15 SQL files, 33 browser tests

## Phase 17: Professional admin, shop words, CMS everywhere ✅
- [x] Admin look: dark sidebar with clear section headings, fixed top bar, panels with header strips, ₹ amounts
- [x] Column headings on every admin list; labelled Edit / Delete buttons; coloured Shown / Hidden / stock labels
- [x] Gift pack words are plain sentences; the numbers show automatically from the rules (no codes)
- [x] Site content → Shop words: bag, buttons, empty pages, checkout, wishlist, notes page and page-not-found wording
- [x] Every category and collection page opens with its own picture or film (phone picture optional)
- [x] Product page in the CMS (Pages → Product page): composition, reviews, “You may also appreciate”, recently viewed, plus any section; reorder, hide, add
- [x] Category & collection pages in the CMS (Pages → Category & collection pages): add sections above or below the banner and products
- [x] Ready-made sections: Best sellers, New arrivals, Gift ideas, Trending now; search and pick the products
- [x] Each product can hand-pick its “You may also appreciate” products; automatic when none are picked
- [x] Clearer section names; “Products I pick” is the first choice in every products section

## Phase 18: One Website screen ✅
- [x] Admin → Website (CMS): tabs Pages, Content, Site settings, Media
- [x] Pick a page, click a section on the left (numbered, eye to show/hide, arrows to move), edit it on the right with Shown on site, View on site, copy, delete and save
- [x] Content (announcements, stories, reels, testimonials, FAQs, boutiques) and Site settings (theme, brand, menus, footer, shop words, SEO) work the same way
- [x] Lists inside a section are cards (Tile 1, Tile 2 …) with move, copy and remove; text lists are numbered
- [x] Leaving with unsaved changes asks first; old admin addresses forward to the new screen
- [x] Tests: 302 unit, 16 SQL files, 33 browser tests

## Phase 19: Easier links, mega menu, tidy notifications, order steps ✅
- [x] Every button and link: “Button text”, then “Button goes to” with simple choices (Product, Category, Collection, Note, Page, Shop page, Other website, Nothing) and a search; no addresses to type
- [x] Mega menu and Phone menu named clearly in Site settings, with a Mega menu shortcut in the sidebar
- [x] Notifications about deleted orders and products are removed with them (test orders no longer fill the bell)
- [x] Orders: the bulk bar only offers steps the chosen orders can still take (no “Mark packed” on packed orders)
- [x] Shipping: plain explanation of the tracking number (AWB) and what happens once Delhivery is connected

## Phase 20: Ready to connect payments, couriers and tracking ✅
- [x] Admin → Connections: Razorpay, Delhivery, India Post and tracking IDs, each with status, what to send, webhook address and a Test button (keys never shown)
- [x] One-step setup: `npm run connect -- razorpay | delhivery | analytics | check` tests each key before saving it (see docs/INTEGRATIONS.md)
- [x] Each order is booked only with its own courier; pick the courier when packing (before, every packed order would have gone to Delhivery)
- [x] India Post wired in and waiting for its business API documents; works by hand meanwhile
- [x] Meta Pixel next to Google Analytics (visits, add to bag, checkout, purchase)
- [x] Parcel weight counts sold items only (samples and gift-pack pours ride inside)
- [x] Catalog setup steps numbered 1–4 in the sidebar

## Phase 21: Google listings in plain words, clearer sample list ✅
- [x] “How it shows on Google” on products, categories, collections and pages: a live Google preview written automatically from the page; “Write my own words” with a plain length guide
- [x] The shop uses the same automatic words, and now honours the words written for categories and collections (they were ignored before)
- [x] Site settings → Google & sharing in plain words
- [x] Free samples list in clear columns: perfume, liquid left, samples it can give, offered

## Phase 22: Shop polish and many more filters ✅
- [x] One small corner everywhere (no mix of pill and square shapes); faint grey text darkened; tiny text enlarged; category strip labels no longer cut off; calmer spacing between home sections
- [x] Filters: offers (on sale, new arrivals, in stock), category, collection, price (bands or your own range), size, fragrance family, accords, notes (searchable), note families, intensity, concentration, longevity, sillage, occasion, season, day or night, wear it as
- [x] Filter panel redesigned: larger text and checkboxes, counts in boxes, choices with no match hidden, chips for short choices, search and “show all” in long lists
- [x] Sort is a proper menu (Featured, Newest, Best sellers, Price low to high, Price high to low); clear Filters button and “Filtered by” chips

## Phase 23: Admin pages in parts ✅
- [x] Product editor, Settings, Shipping, the order page and the Dashboard list their parts on a side menu and show one part at a time (same pattern as the Website screen)
- [x] Each part shows a short hint and a tick when filled in; saving with a problem jumps to the part that needs fixing
- [x] Order page: status and next steps always on top; items, customer, shipping, payment and history as parts
- [x] Dashboard: Needs attention, Sales, Orders, Payments and refunds, Stock and products, Store setup

## Phase 24: Public site audit ✅
- [x] One header everywhere (product, story, account and order pages had their own, without search or account); checkout keeps a quiet header with “Secure checkout”; sign-in pages show the logo
- [x] Logo intro plays once per visit and only when the visit starts on the home page (it replayed on every page load, including product links from Google)
- [x] Product cards: full name on up to two lines (was cut off), price below with “% off”; same on listings, search and gift pack
- [x] Prices read ₹6,600 everywhere (was “RS. 6,600” on some screens and ₹ on others)
- [x] Product page: bigger price, one delivery line instead of two, buy box centred beside the bottle
- [x] Section headings share one style; serif kept only for editorial and quote moments
- [x] Home: hero film numbers no longer doubled, category tile button no longer wraps, editorial tiles fill their row, reel captions end with “…”, a clear Pause/Play button for the video row
- [x] Phone tab bar: Home, Shop, Saved, Account, Bag with the current page marked (the theme switch was a tab)
- [x] Videos show a still picture while they load (menu tiles were black boxes)
- [x] Footer: newsletter as a clear panel, readable links, bottom row aligned, centred on phones; gift-pack bar no longer covers it
- [x] Remaining round buttons made square; big empty gaps above the footer and at the top of listing pages trimmed
- [x] Account: “Start shopping” when there are no orders; tab names in capitals like the rest of the site

## Phase 25: Readability and phones ✅
- [x] Measured every public page on phone (360 px), tablet and desktop, light and dark: text size, colour contrast, tap size, phone width
- [x] Smallest text raised from 10.5 to 11.5 px (capital-letter labels only); small grey text and prices one step larger; thin weights on small text made regular
- [x] Brand gold-brown as small text now uses a deeper shade worked out from the Theme colour (5 : 1 on white), so labels, “% off” and footer headings are easy to read; buttons with white words use it too
- [x] Faint grey and white text in dark mode brightened; disabled buttons readable (not white on grey)
- [x] Form fields 16 px on phones and tablets, so the screen no longer zooms in when typing
- [x] Bigger tap areas: header icons, quantity buttons, photo dots, bag remove, back links, menu close, accordions, footer links
- [x] Tablet: category tiles in a grid (the sliding strip only on wide screens); section headers no longer squeeze their links; phone shop toolbar fits on one row; account tabs wrap instead of hiding
- [x] Results: tiny text 116 → 14 (all capital-letter labels), hard-to-read text 44 → 8 (all text over photos, which the scan cannot see), small tap areas 48 → 29 (inline text links); nothing wider than the screen

## Phase 26: Brutal testing and hardening ✅
- [x] Live attack probe (`npm run security:probe`, 82 checks): strangers and customers can't read or change other people's data, orders, prices, stock, coupons, refunds or roles; edge functions, webhooks and uploads refuse them
- [x] Whole-journey tests as customers and admin (`npm run test:scenarios`, 49 checks): coupons (once only, freed on cancel), the last bottle bought by two people at once, packing → shipping → delivery, reviews and moderation, returns and refunds, gift packs, archived products, back-in-stock, wishlist
- [x] Fixed: a return could list the same bottle twice and put two back on the shelf for one sold (database fix + test)
- [x] Fixed: robots.txt had been deleted by accident, so the live site told search engines to skip everything; restored with private pages kept out
- [x] Fixed: the security policy blocked the Meta Pixel; now allowed
- [x] Fixed: if the database can't be reached the shop said "Nothing here yet" and products showed the 404; now a clear "We can't reach the shop right now" with Try again, retrying by itself
- [x] Fixed: any page error blanked the whole site; now a calm message with Reload and Home, and old tabs reload once after a new release
- [x] Fixed: tab titles read "SAUDAGAR PERFUMES" (wrong name); private pages and missing products stay out of search results
- [x] Post-login links refuse hidden tab or newline tricks
- [x] npm audit: 0 vulnerabilities (zod 4, Vite, PostCSS parser, source maps, minimatch under typescript-eslint)
- [x] The database audit script no longer prints the JWT secret; test clean-up also removes test coupons and sign-ups
- [x] Every admin page and part opens without errors; the live site has no console errors or failed requests

## Phase 27: Excel product sheet ✅
- [x] Spreadsheets → Import new products now downloads a real Excel file (.xlsx) to send to whoever fills in the products: a How to fill tab, the Products tab, an Other sizes tab, a Choices tab and a filled-in Example
- [x] One row per product; 30 / 50 / 100 ml each have a price and MRP column; any other size (attar 3 / 6 / 12 ml, gift box) goes on the Other sizes tab with its own price, SKU, stock and parcel size
- [x] Every field of the product editor is in the sheet: description, badge, concentration line, stock, free sample, extra categories, collections, You may also appreciate, photos, the whole scent type (family, accords with strength, concentration, intensity, longevity, sillage, seasons, day / night, occasions, wear it as), notes, story, three extra page sections, vegan / cruelty free, all label details, visibility switches, parcel weight and box, Google text, internal note
- [x] Only Product name, Main category and one price are required; required columns are yellow, every column has a grey hint, dropdowns show the store's current categories, scent choices, notes and products
- [x] Photos by file name: upload them to the Media library first, the sheet finds them (full links also work)
- [x] Upload the filled .xlsx straight back (no "save as CSV"); the preview lists problems in plain words, things worth a look, products already in the store (left alone) and everything that will be created; nothing is saved until Import
- [x] Missing categories, collections, notes and scent choices are created on import

## Phase 28: Content moved from saudagarperfumers.in ✅
- [x] All 107 listings from the old WooCommerce shop brought over as 102 products (Hudson Valley ×2, Guidance, Khamra → Khamarah, SRK → SSRK and Aventus → Creed Aventus merged; Fakhir and Fakhir Attar kept apart)
- [x] Every product filled in like one added in the editor: sizes, prices and MRP, notes pyramid, scent family, accords, concentration, gender, intensity, longevity, sillage, season, day / night, occasion, short and full description, inspiration, how to wear, compliance defaults, parcel weights, Google text
- [x] Details the old site didn't have were filled in; each product's internal note lists exactly which ones, so they can be checked
- [x] Stock: 1 L for every in-stock perfume, 0 for the out-of-stock ones (Red Tobacco, Jazeera Magic, Ice Land); combos counted in boxes
- [x] Every in-stock perfume offered as a free sample
- [x] Photos: the plain Saudagar bottle for each size (30, 50, 100 ml); Ocean Blue, White Code and Black Code have their own photos; the combo photo is on the 5 × 20 ml Gift Set; all Drive photos and all old-site photos are in the Media library (as WebP)
- [x] Categories: Men, Women, Unisex, Inspired Perfumes, Floral Perfumes, New Perfumes, plus Signature Fragrances and New Collections from the old home page
- [x] Home page rebuilt in the old site's order: hero with a new picture, Saudagar Perfumers ribbon, Our Signature Fragrance, New Collections, categories, Floral Perfumes, Inspired Perfumes
- [x] Shipping, Refund and Returns, Privacy and Terms pages now carry the old site's words; Contact Us has their address and email plus our phone and WhatsApp
- [x] Menu, mobile menu, footer, search suggestions and Google text rewritten from the old site; our sample products, stories, reels, testimonials, announcements, boutiques, collections and story page text removed
- [x] Old links (products, categories, policy pages, blog) redirect to the new pages once the domain moves
- [x] Not copied (template filler on the old site): Glozin About Us, 12 fashion blog posts, FAQ with blanks, Special Offers, Coming Soon; not copied (features): AI chat, Request a callback, Compare

## Phase 29: Shop polish ✅
- [x] Add to bag: the bottle of the size picked flies into the bag; gift sets and combos fly the premium 100 ml bottle (set in Site content → Product page)
- [x] Picking a size moves the gallery to that size's bottle (desktop and phones); the quick-add popup shows and flies the picked size too
- [x] Plain bottle photos trimmed so 30, 50 and 100 ml show at the same scale; the 100 ml no longer sits low under the page dots
- [x] Glow behind every photo; the gallery works for any number of photos (the gift set has five)
- [x] Product page: Back button and breadcrumb; "Inspired by …" line; key facts (concentration, how long it lasts, projection, gender); sizes show their price; price per ml; stock with a coloured dot; notes at a glance
- [x] Product cards: category, name, sizes, "From" price, MRP and % off; quick add always visible on phones
- [x] Home rows: 12 products a page with page numbers; "How many" can now go up to 120
- [x] Home sections back with real content: Ocean Blue campaign banner, For him / For her / Unisex tabs, three picture tiles, a second ribbon, the Saudagar brand block and the brand text with popular searches; testimonials and reels added but switched off until there are real ones
- [x] Fixed: products that loaded after their row came into view (or a new page of them) stayed invisible
- [x] Light theme: links on text pages are now readable; menu and category tiles use real photos; menu button no longer reads "Shop Shop all"

## Phase 35: The old site's addresses ✅ (migration 0045 run by the owner)
- [x] Every page lives at the old WooCommerce site's exact address, slash at the end included: /shop/, /product/…/, /product-category/mens/ (womens, unisex, inspired-perfumes, floral-perfumes, new-perfumes), /my-account/ (edit-address, edit-account, view-order, lost-password), /shopping-cart/ and /cart/, /checkouts/, /wishlist/, /contact-us/, /shipping-policy/, /refund_returns/, /privacy-policy-2/, /terms-of-use/
- [x] 18 products use their old-site links again (fabhir, havana-ice, alluri, white-code-perfume…); names on the page stay spelled correctly. The 5 merged duplicates (srk, guidance-2, hudson-valley-copy, aventus, khamra) redirect
- [x] Every saved menu, footer, home section and product row link was moved to the new addresses; our previous addresses (/categories/…, /pages/…, /account, /orders/…) redirect
- [x] New pages: About Us (/about-us/) and FAQ (/faq/, 13 questions in Content → FAQs), both written from the store's own policies and settings; Track Order (/track-order/: order number + email, no sign-in, 10 tries per 10 minutes); the bag as a full page (/shopping-cart/); All categories (/categories/); Recently viewed (/recently-view-products/)
- [x] Pages made in Admin → Pages now live at /their-link/; links the shop already uses are refused; saving a page keeps an old link like refund_returns exactly
- [x] Delivery is free on every order, as the Shipping Policy says
- [x] Old site leftovers redirect: blog posts, Special Offers, Compare, Coming Soon, /category/, /tag/, /author/, /?s= search
- [x] sitemap.xml lists the new addresses (needs `npm run functions:deploy`)

## Phase 36: Customers and orders from the old shop ✅ (migrations 0046–0049)
- [x] Read-only copy of the old WooCommerce shop (scripts/old-site/woo-pull.mjs → scripts/old-site/out/woo/, gitignored)
- [x] 1,895 customer accounts moved (no password: "Forgot password" once; the sign-in and create-account pages say so; no welcome code); 1,630 saved addresses
- [x] 1,174 paid orders moved with their old numbers (Track order takes "2140" or "#2140"): completed → Delivered, returned → Returned, processing from the last 30 days → waiting to pack (27), older processing → Delivered with a note, paid-then-cancelled → Cancelled. The 966 never-paid checkouts were left out
- [x] Reconciled with the old shop: orders, lines, ₹12,05,779, accounts, 0 welcome codes, 0 admin alerts (`--check`)
- [x] Safe to re-run or undo (docs/OLD_SITE_MOVE.md): id map with batches, 200-order all-or-nothing transactions, transaction-local import flag (no switched-off triggers), backup, `--rollback <batch>` (tested: exact restore, then re-moved)
- [x] Best sellers row on the home page, from real sales (Ice Land, Ocean Blue, Blue Musk, Black Code…)
- [x] Bug fix: a product's units sold never went up (only its sizes'), so "Best selling" never worked; now covered by the order test
- [ ] Before the domain switch: pull + move again for the newest orders; then delete the WooCommerce key

## Owner to-do before going live (see docs/SETUP.md and docs/SUPABASE.md)
- [ ] Run `npm run hook:secret` (automatic refunds); delete the unused Singapore Supabase project
- [ ] Supabase Pro, SMTP, domain
- [ ] After SMTP: turn on email confirmation (`CONFIRM_EMAIL=on`, docs/SETUP.md §5); with Pro: leaked-password check; optionally a Turnstile CAPTCHA on sign-up
- [ ] Send Razorpay, Delhivery and India Post details (see docs/INTEGRATIONS.md); GA4 / Meta Pixel IDs
- [ ] Courier confirmation for shipping perfume; Delhivery token (optional)
- [x] Replace sample products and policy text (phase 28)
- [ ] GSTIN and business details
- [ ] Check the filled-in product details (each product's internal note) and enter real stock
- [ ] Change the test admin password

---

## Removed by owner
- ~~WhatsApp automation (templates, order messages, abandoned bag, campaigns)~~, removed 2026-11-07
- Kept: floating "chat on WhatsApp" button (plain link)
