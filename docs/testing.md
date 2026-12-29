# Testing

## Automated tests

Vitest + Testing Library. Config: `vitest.config.ts` (jsdom, setup
`src/test/setup.ts`). Test files:
- `src/test/app-routing.test.tsx`
- `src/test/footer-auth.test.tsx`
- `src/test/marketplace.test.ts`

Run: `bun run test`.

## Manual verification

- Typecheck: `bun x tsc --noEmit`.
- Build: `bun run build`.
- Browser checks at 320, 360, 375, 390, 430, 768, 820, 1024, 1280, 1440,
  1920, 2560 px (portrait and landscape). Tested widths in practice: 390, 768,
  1280.
- Microsoft Edge used for visual comparison against reference.
- Verify service pages across multiple tools, logos, forms, related services,
  resources, tabs, navigation.

## Service page verification slugs

`unlocktool-6m`, `unlocktool-12m`, `unlocktool-3m`, `amt-rent-2h`,
`files-tecno`, `network-unlock`.

## Not yet tested

- Signed-in ordering end-to-end (no test account credentials).
- Native Safari/Firefox/Edge full checks (Edge done; Safari/Firefox unavailable).