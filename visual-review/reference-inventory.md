# TECHFIXUNLOCKER HUB — Reference Screenshot Inventory

Archive: `TECHFIXUNLOCKER_Reference_Photos (1).zip`
Manifest: `TECHFIXUNLOCKER_Reference_Photos/manifest.json`

## Archive checks

- Files in archive: **67** (66 images + `manifest.json`).
- Manifest entries: **66**.
- SHA-256 check: **66 matched, 0 missing, 0 extra**.
- Contact sheets: `techfix_reference_contact_sheet.jpg`, `review_batch2.jpg` (composites of individual screenshots).
- Unique individual screenshots: **64**.

## Status legend

- `NOT STARTED` — not inspected.
- `INSPECTED` — opened and reviewed; no code change required or not yet changed.
- `IMPLEMENTED` — code exists or was added; build/type check passed.
- `VISUAL COMPARISON FAILED` — browser comparison still shows differences.
- `CORRECTIONS IN PROGRESS` — changes made, visual verification not finished.
- `VISUALLY VERIFIED` — actual browser screenshot compared with the reference.
- `FUNCTIONALLY VERIFIED` — available interactions tested.

> Honest note: this session compared the supported public pages, demo account pages,
> dark mode, login dialog, language selector, mobile drawer and responsive widths
> 320–1920px. Authenticated pages behind real login were not browser-tested because
> no test-customer credentials are available. Those remain `INSPECTED`/`IMPLEMENTED`.

## Session fixes (before → after)

| Item | Before | After |
|---|---|---|
| Desktop hero cards overlapping hero text | `captures/home-1440.png` | `captures/home-1440-v2.png` |
| Mobile hero title clipped on the active card | `captures/cdp-home-390.png` | `captures/cdp-home-390-v2.png` |
| Tablet header overflow at 1024px (page width 1073px) | audit: `scrollWidth 1073` at 1024px | `captures/home-1024.png` (`scrollWidth 1024`) |
| Dark mode unreadable text and white cards | `captures/home-dark-1440.png`, `captures/services-dark.png` | `captures/home-dark-v2.png`, `captures/services-dark-v2.png`, `captures/demo-dark-v2.png`, `captures/auth-dark-v2.png` |
| Login dialog missing the dark brand panel | `captures/login-modal-1440.png` | `captures/login-modal-v2-1440.png`, `captures/login-modal-v2-390.png` |

Other verified captures: `home-768.png`, `services-1440.png`, `service-detail-1440.png`,
`auth-1440.png`, `icloud-1440.png`, `demo-dashboard-1440.png`, `demo-wallet-1440.png`,
`demo-orders-1440.png`, `wallet-form-1440.png`, `wallet-form-390.png`,
`language-open-1440.png`, `mobile-drawer-390.png`.

## Inventory

| # | Reference filename | Page / feature | Viewport / device | Mode | State | TECHFIX target | Status |
|---|---|---|---|---|---|---|---|
| 1 | `1179BCC5-9778-424A-BB18-9FF2F21ECA4B.png` | Supabase project dashboard | Desktop | Light | Admin | Deployment / Supabase setup | INSPECTED |
| 2 | `IMG_30D9CFC0-E27E-4C8A-AAEC-3D672E3ED97A.jpeg` | TECHFIX homepage hero + social proof | Desktop photo | Dark hero | Guest | `/` hero + SocialProof | VISUALLY VERIFIED |
| 3 | `IMG_3256.webp` | Competitor mobile homepage hero | Mobile | Dark hero | Guest | `/` mobile hero | VISUALLY VERIFIED |
| 4 | `IMG_3257.webp` | Competitor mobile menu / contact | Mobile | Light | Guest | Mobile drawer + Support | VISUALLY VERIFIED |
| 5 | `IMG_52A50B9F-D30B-4741-91FC-74711A2F9E78.jpeg` | TECHFIX footer + social proof | Desktop photo | Dark footer | Guest | Footer + SocialProof | INSPECTED |
| 6 | `IMG_F5FE22D6-DF71-4AAF-9D5B-B2F10C2CCA12.jpeg` | TECHFIX hero service deck | Desktop photo | Dark hero | Guest | `HeroVisual` | VISUALLY VERIFIED |
| 7 | `Screenshot 2026-12-15 121421.webp` | Competitor hero card CTA | Mobile | Dark hero | Guest | Hero card | VISUALLY VERIFIED |
| 8 | `Screenshot 2026-12-15 121505.webp` | Competitor desktop homepage | Desktop | Dark hero | Guest | `/` | VISUALLY VERIFIED |
| 9 | `Screenshot 2026-12-15 132229.webp` | Country / payment flags strip | Mobile crop | Light | Guest | `CountryFlagNetwork` + `PaymentMethodLogos` | VISUALLY VERIFIED |
| 10 | `Screenshot 2026-12-15 150226.webp` | Hero card (053LLM) | Mobile | Dark hero | Guest | Hero card | VISUALLY VERIFIED |
| 11 | `Screenshot 2026-12-15 151219.webp` | Mobile hero deck | Mobile | Dark hero | Guest | Hero deck | VISUALLY VERIFIED |
| 12 | `Screenshot 2026-12-15 151328.webp` | Mobile hero deck alternate state | Mobile | Dark hero | Guest | Hero deck | VISUALLY VERIFIED |
| 13 | `Screenshot 2026-12-15 162546.webp` | Hero card with price + CTA | Mobile | Dark hero | Guest | Hero card | VISUALLY VERIFIED |
| 14 | `Screenshot 2026-12-15 164931.webp` | Competitor price-card overlap bug | Mobile crop | Dark hero | Guest | Avoid overlap in hero cards | VISUALLY VERIFIED |
| 15 | `Screenshot 2026-12-16 083323.webp` | Hero card variant | Mobile | Dark hero | Guest | Hero card | VISUALLY VERIFIED |
| 16 | `Screenshot 2026-12-16 091258.webp` | Hero card variant | Mobile | Dark hero | Guest | Hero card | VISUALLY VERIFIED |
| 17 | `image(1).webp` | GitHub Actions billing locked | Desktop | Light | Admin | Deployment / GitHub | INSPECTED |
| 18 | `image(10).webp` | Namecheap domain search `fthub.online` | Desktop | Light | Admin | Domain / infra | INSPECTED |
| 19 | `image(2).webp` | Country / payment strip crop | Mobile crop | Light | Guest | Country + payment selectors | VISUALLY VERIFIED |
| 20 | `image(20261214-084504).png` | Full homepage hero | Desktop | Dark hero | Guest | `/` | VISUALLY VERIFIED |
| 21 | `image(20261215-061727).webp` | GitHub payment authorization failed | Desktop | Light | Admin | Deployment / GitHub | INSPECTED |
| 22 | `image(20261216-073820).webp` | Service catalogue long list | Desktop | Light | Guest | `/services` | VISUALLY VERIFIED |
| 23 | `image(20261216-105328).webp` | Customer login modal | Desktop | Split dark/light | Guest | Auth dialog / `/auth` | VISUALLY VERIFIED |
| 24 | `image(20261216-195634).webp` | TECHFIX mobile dashboard | Mobile | Light | Authenticated | `/dashboard` | VISUALLY VERIFIED (demo sample) |
| 25 | `image(20261216-200053).webp` | TECHFIX mobile wallet + deposits | Mobile | Light | Authenticated | `/wallet` | VISUALLY VERIFIED (demo layout only) |
| 26 | `image(20261218-071345).webp` | Competitor desktop homepage | Desktop | Light | Guest | `/` | VISUALLY VERIFIED |
| 27 | `image(20261218-071435).webp` | Competitor service detail | Desktop | Light | Guest | `/services/$slug` | VISUALLY VERIFIED |
| 28 | `image(20261218-071531).webp` | Login modal with dark brand panel | Desktop | Dark brand panel | Guest | Auth dialog | VISUALLY VERIFIED |
| 29 | `image(20261218-071731).webp` | Floating AI assistant widget | Mobile | Light | Guest | AI float + `/assistant` | VISUALLY VERIFIED (float; chat needs login) |
| 30 | `image(20261218-071827).webp` | Competitor dashboard desktop | Desktop | Light | Authenticated | `/dashboard` | VISUALLY VERIFIED (demo) |
| 31 | `image(20261218-071954).webp` | Competitor dashboard mobile | Mobile | Light | Authenticated | `/dashboard` | INSPECTED |
| 32 | `image(20261218-072304).webp` | AI + iCloud floating controls | Mobile | Light | Guest | AI float + iCloud float | VISUALLY VERIFIED |
| 33 | `image(20261218-072327).webp` | AI assistant icon state | Mobile | Light | Guest | AI float | VISUALLY VERIFIED |
| 34 | `image(20261218-072350).webp` | AI assistant suggestions panel | Mobile | Light | Authenticated | `/assistant` | INSPECTED |
| 35 | `image(20261218-072456).webp` | AI assistant full chat | Mobile | Light | Authenticated | `/assistant` | INSPECTED |
| 36 | `image(20261218-072515).webp` | AI assistant reply state | Mobile | Light | Authenticated | `/assistant` | INSPECTED |
| 37 | `image(20261218-073325).webp` | iCloud checker panel | Mobile | Light | Guest | `/icloud-checker` | VISUALLY VERIFIED |
| 38 | `image(20261218-073402).webp` | Language selector dropdown | Mobile | Dark | Guest | Header / drawer language menu | VISUALLY VERIFIED |
| 39 | `image(20261218-073433).webp` | Account order tracking | Mobile | Light | Authenticated | `/orders` tracking modal | VISUALLY VERIFIED (demo orders) |
| 40 | `image(20261218-073534).webp` | Account dashboard desktop | Desktop | Light | Authenticated | `/dashboard` | VISUALLY VERIFIED (demo) |
| 41 | `image(20261218-074224).webp` | Account dashboard alternative state | Desktop | Light | Authenticated | `/dashboard` | INSPECTED |
| 42 | `image(20261218-074329).webp` | Order status modal | Mobile | Light | Authenticated | Order tracking | CORRECTIONS IN PROGRESS (demo only) |
| 43 | `image(20261218-074516).webp` | Countdown / rental timer card | Mobile | Light | Authenticated | Order tracking timer | INSPECTED |
| 44 | `image(20261218-074554).webp` | Dashboard with recent transactions | Desktop | Light | Authenticated | `/dashboard` | VISUALLY VERIFIED (demo) |
| 45 | `image(20261218-074639).webp` | Payment disruption notice | Desktop | Light | Guest | Wallet notice | IMPLEMENTED (static notice only; no live status feed) |
| 46 | `image(20261218-080450).webp` | Add balance page with sidebar | Desktop | Light | Authenticated | `/wallet` | IMPLEMENTED (real sidebar page not browser-tested) |
| 47 | `image(20261218-080533).webp` | Add balance amount presets | Desktop | Light | Authenticated | Wallet amount presets | VISUALLY VERIFIED (form preview) |
| 48 | `image(20261218-080617).webp` | Payment method selection + total | Desktop | Light | Authenticated | Wallet method grid + summary | VISUALLY VERIFIED (form preview) |
| 49 | `image(20261218-080740).webp` | Phone entry / sending state | Desktop | Light | Authenticated | Wallet phone + pending state | IMPLEMENTED (not browser-tested) |
| 50 | `image(20261218-080821).webp` | Transactions list | Desktop | Light | Authenticated | `/transactions` | IMPLEMENTED (demo transactions captured) |
| 51 | `image(20261218-080903).webp` | Transactions / payment history | Desktop | Light | Authenticated | `/transactions` | INSPECTED |
| 52 | `image(20261218-080942).webp` | Invoice list / receipt view | Desktop | Light | Authenticated | `/invoices` | INSPECTED |
| 53 | `image(20261218-081051).webp` | Reseller API page | Desktop | Light | Authenticated | `/reseller-api` | IMPLEMENTED (no API backend; Not enabled page) |
| 54 | `image(20261218-081123).webp` | Add balance crypto / Binance Pay | Desktop | Light | Authenticated | Wallet (supported methods only) | NOT SUPPORTED (no crypto provider configured) |
| 55 | `image(20261218-081436).webp` | Full service catalogue grid | Desktop | Light | Guest | `/services` | VISUALLY VERIFIED |
| 56 | `image(20261218-101624).webp` | Payment success confirmation | Mobile/desktop | Light | Authenticated | Wallet success dialog | IMPLEMENTED (only from server-confirmed `approved`; never triggered live) |
| 57 | `image(20261218-101646).webp` | Invoice / receipt detail | Desktop | Light | Authenticated | `/invoices` | INSPECTED |
| 58 | `image(4).webp` | GitHub deploy keys page | Desktop | Light | Admin | Deployment / GitHub | INSPECTED |
| 59 | `image(5).webp` | SSH login to VPS | Desktop | Dark terminal | Admin | Deployment / VPS | INSPECTED |
| 60 | `image(6).webp` | GitHub Actions new secret form | Desktop | Light | Admin | Deployment / GitHub | INSPECTED |
| 61 | `image(7).webp` | SSH key auth + host keys | Desktop | Dark terminal | Admin | Deployment / VPS | INSPECTED |
| 62 | `image(8).webp` | GitHub repository secrets list | Desktop | Light | Admin | Deployment / GitHub | INSPECTED |
| 63 | `image(9).webp` | Failed deploy workflow runs | Desktop | Light | Admin | Deployment / GitHub | INSPECTED |
| 64 | `image.webp` | Country / payment selector close-up | Mobile crop | Dark | Guest | Country + payment selectors | VISUALLY VERIFIED |
| 65 | `review_batch2.jpg` | Contact sheet 2 | Contact sheet | Mixed | Mixed | Composite of references | INSPECTED |
| 66 | `techfix_reference_contact_sheet.jpg` | Contact sheet 1 | Contact sheet | Mixed | Mixed | Composite of references | INSPECTED |

## Duplicate and near-duplicate notes

- `review_batch2.jpg` and `techfix_reference_contact_sheet.jpg` are contact sheets. They repeat images already listed above.
- `image(2).webp`, `Screenshot 2026-12-15 132229.webp`, and `image.webp` show the same country/payment selector area at different crops. They are not byte-identical duplicates.
- `Screenshot 2026-12-15 151219.webp` and `Screenshot 2026-12-15 151328.webp` show the same mobile hero deck at different animation states. They are not duplicates.
- `image(20261218-073534.webp)` and `image(20261218-074224.webp)` show the same dashboard page at different scroll/width states. They are not duplicates.
- `image(20261218-080821.webp)` and `image(20261218-080903.webp)` show the same transactions area with different scroll/state.
- `image(20261218-101624.webp)` and `image(20261218-101646.webp)` are the payment confirmation and invoice/receipt screenshots mentioned in the manifest note.

## Changes made this session

- Merged latest `main` (2 commits: hero rebuild and phone country menu) into `feature/full-marketplace-visual-recreation`; kept main hero/country selector and branch features.
- Removed old branch hero-deck CSS that overrode the new main hero and caused card text overlap.
- Fixed mobile active hero card title clipping.
- Fixed 1024px header overflow caused by visible Login/Register labels.
- Added dark-mode surface and text overrides for hero, picks, service cards, category cards and body.
- Added desktop split login dialog with dark brand panel (matches reference 28); mobile keeps the compact dialog.
- Verified responsive audit: no horizontal page overflow at 320, 360, 375, 390, 414, 430, 600, 768, 900, 1024, 1280, 1440, 1920px across `/`, `/services`, service detail, `/auth`, `/register`, `/support`, `/icloud-checker`, `/demo`, demo wallet and demo orders.
- Language dropdown opens, saves choice locally and updates the header label (page copy remains English).
- Dark mode toggle works on home, services, demo and auth pages.
- Wallet form (amount presets, FimiPay method grid, summary, phone field) visually checked through a temporary demo render; real submission not performed and no payment was simulated.

## Review notes for authentication / wallet / FimiPay changes

- `auth-form.tsx`/`session.tsx`: adds password strength checks, friendlier error messages, recovery marker and OAuth error cleanup. No change to Supabase project, roles or customer data.
- `fimipay.server.ts` / `webhook.ts`: HMAC signature verification on raw body, then server-to-server status check and amount verification before crediting. Success dialog in `wallet-view.tsx` only opens when the server reports `depositStatus === "approved"`.
- `.env` and `deploy/activate.sh` remain uncommitted local changes.

## Not implemented because the backend/feature is not available

- Online iCloud FMI lookup (`/icloud-checker` shows offline notice and WhatsApp help).
- Reseller API key creation and API endpoint (`/reseller-api` shows "Not enabled" and WhatsApp request CTA).
- Full site translation for the language selector.
- Live payment disruption status.
- Binance Pay / crypto deposit method.

## Deployment

- Not deployed. Live site was not touched. Do not merge or deploy until review and deployment authorization.
