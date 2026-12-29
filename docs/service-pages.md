# Service pages

All code lives in `src/components/marketplace/service-pages/`:

- `types.ts`: `ServicePageTab`, `ServiceResource`, `ServiceResourceKind`,
  `ToolProfile`, `ServicePageField`, `ServicePageFieldId`, `ServicePageSpec`,
  `ServicePageFormValues`, `ServiceHighlight`.
- `servicePage.data.ts`: `toolProfiles` record keyed by brand.
- `productArtwork.data.ts`: `ArtworkTheme`, `artworkTheme`, `serviceRibbon`,
  `servicePeriodLabel` for the themed product artwork.
- `servicePage.logic.ts`: `getToolProfile`, `buildServicePageSpec`,
  `validateOrderForm`, `buildOrderNote`, `validateOrder`, `ORDER_NOTE_MAX`,
  `productHighlights`, `validateLogin`, `friendlyAuthError`, `deliveryBars`,
  `splitPriceLabel`, `pickRelatedServices`.
- `classNames.ts`: `cx` helper mapping class names through the CSS module.
- `ServiceDetailPage.tsx`: main page component (header/order card, description
  card, sidebar, auth dialog).
- `ProductBox.tsx`: `ProductArtwork` (alias `ProductBox`), the themed 3D-style
  product box built around the authentic brand logo.
- `ServiceTabs.tsx`: Overview / Features / Brands tabs.
- `ServiceResources.tsx`: official resource links and help/policy links.
- `ProviderFulfilment.tsx`: provider sidebar card (fulfilment, delivery,
  protection, support, official site).
- `ServiceDetailPage.module.css`: page-scoped styles.
- `index.ts`: barrel export for the route (re-exports `ServiceDetailPage` plus
  shared logic helpers and types).

Route: `src/routes/services_.$slug.tsx` (thin; loader/head/error/notFound).

## Form fields

Fields depend on the service category; `imei` is shown first whenever
`requires_imei` is true, for every category.

- License services: `imei` (if `requires_imei`) + `email` + `username` + `note`.
  Email hint: "Create your account on the official {brand} website first, using
  the same email." Username hint: use existing account username.
- Rental services: `imei` (if `requires_imei`) + `deviceModel` (required) +
  `preferredTime` (optional) + `note` (optional).
- Files services: `imei` (if `requires_imei`) + `deviceModel` (required) +
  `softwareVersion` (optional) + `note` (optional).
- IMEI/other services: `imei` (if `requires_imei`) + `deviceModel` (optional) +
  `note` (optional).

Guest view shows service fields + "Login to order" (opens `AuthDialog`) +
"Create a free account". Signed-in view submits via `placeOrder`.

## Order packing

`placeOrder` still receives `{ serviceId, imei, note }`. `buildOrderNote`
serialises extra fields into `note`:

- License services: `"Email: ... | Username: ..."`, with an optional
  `"\nNotes: ..."` suffix.
- Other categories: newline-separated `Device model: ...`,
  `Preferred start time: ...`, `Software version: ...`, `Notes: ...` lines.

`validateOrder` runs `validateOrderForm` and also enforces
`ORDER_NOTE_MAX = 500` on the generated note. The server still enforces the
final `place_order` checks.

## Related services

`pickRelatedServices(services, current, 2)` — ranked by same brand + category,
same brand, then same category, max 2 cards in the sidebar.

## Resources

Official links per tool (download/account/link) from `toolProfiles`. The
resources note reads "Register an account before submit" for license services.

## Tabs

Overview (highlights + tool overview), Features (with count), Brands (with
count, supported brands + other services for the brand).
`role=tablist/tab/tabpanel`, arrow/Home/End keyboard navigation, Framer Motion
fade guarded by reduced-motion.

## Product art

The detail page uses `ProductArtwork` (`ProductBox.tsx`) with per-brand themes
from `productArtwork.data.ts`, authentic flat brand logos from
`/brands/{slug}.png` (via `brandImageSrc`), a category ribbon and the real
service period. `src/components/marketplace/other-features/product-art.tsx`
remains the shared flat logo component used by cards, hero and quick order.

## Related quick order

The desktop Quick Order modal lives in
`src/components/marketplace/home-page/quick-order/` and is mounted once by
`QuickOrderProvider` in `src/routes/__root.tsx`. It reuses the same
`placeOrder` contract (`imei` + `note`) and opens from product cards at
`>= 1024px`; smaller screens keep normal link navigation.
