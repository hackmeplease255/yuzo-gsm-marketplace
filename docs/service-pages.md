# Service pages

All code lives in `src/components/marketplace/service-pages/`:
- `types.ts`: `ServicePageTab`, `ServiceResource`, `ToolProfile`, `ServicePageField`,
  `ServicePageSpec`, `ServicePageFormValues`, `ServicePageFieldId`.
- `servicePage.data.ts`: `toolProfiles` record keyed by brand.
- `servicePage.logic.ts`: `getToolProfile`, `buildServicePageSpec`, `validateOrderForm`,
  `validateLogin`, `friendlyAuthError`, `deliveryBars`, `splitPriceLabel`,
  `pickRelatedServices`.
- `ServiceDetailPage.tsx`: main component.
- `ServiceDetailPage.module.css`: styles.
- `index.ts`: barrel export.

Route: `src/routes/services_.$slug.tsx` (thin; loader/head/error/notFound).

## Form fields

- IMEI services: `imei` (if requires_imei) + `note` (optional).
- License services: `imei` (if requires_imei) + `email` + `username`. Email hint:
  "Create your account on the official {brand} website first, using the same email."
  Username hint: use existing account username.
- Rental services: `imei` (if requires_imei) + `note` (optional).
- Files services: `imei` (if requires_imei) + `note` (device/file details).
- Guest view shows service fields + "Login to order" (opens AuthDialog) +
  "Create a free account". Signed-in view submits via `placeOrder`.

## License order packing

`submitOrder` packs email/username into `note` as
`"Email: ... | Username: ..."` when the spec has email/username fields.

## Related services

`pickRelatedServices(services, current, 2)` — same brand first, then same
category, max 2 cards.

## Resources

Official links per tool (download/account/link) from `toolProfiles`. Resources note
adds "Register an account before submit" for license services.

## Tabs

Overview, Features (with count), Brands (with count). `role=tablist/tab/tabpanel`,
arrow-key navigation, Framer Motion fade.

## Product art

`ProductArt` (`src/components/marketplace/other-features/product-art.tsx`) uses
authentic flat brand logos from `/brands/{slug}.png`. No 3D box artwork.