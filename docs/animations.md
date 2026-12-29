# Animations and visual system

## Motion library

Framer Motion 14. Used throughout: page transitions, scroll reveals, card
hover, button scale, modal spring, navbar, backgrounds, loading, toasts.

## Key patterns

- `useReducedMotion()` guards animations; respect `prefers-reduced-motion`.
- Service page tabs: `motion.div key={tab}` with `initial`/`animate` only
  (AnimatePresence removed to avoid stuck panels).
- `RevealSection` for scroll fade-up.
- `AnimatedNumber` for counters.
- `RentalCountdown` ticks every second.

## Design tokens

Semantic tokens live in `src/styles.css` (Tailwind v4 `@theme`): brand navy,
electric blue, gold, success/error, etc. Admin styles in `src/admin.css`.

## Imagery

- Brand logos: `public/brands/*.png` + `manifest.json`.
- Country flags: `public/flags/*.svg`.
- `ProductArt` / `BrandLogo` resolve brand to logo file.
- Circuit background SVG: `public/circuit.svg`.

## Components

- `PageLoadingProvider` + `LoadingOverlay` (`home-page/loading/`), `MobileTabBar`,
  `ToolDock`, `HeroFan`, `HeroBoard`, `SocialProof`, `QuickOrderModal`,
  `ScanReveal`.

## Page loading layer

- `src/components/marketplace/home-page/loading/` owns the translucent glass
  overlay, brand lockup, four-bar signal indicator and network monitor.
- The provider shows the overlay for the initial page load (minimum visible
  window plus a hard failsafe) and for route changes slower than
  `ROUTE_SHOW_DELAY_MS`; quick navigations and search-only updates do not flash it.
- Network quality combines `navigator.connection` hints (`effectiveType`,
  `downlink`, `rtt`, `saveData`), online/offline events and observed fetch
  timing/failures. Repeated failures are required before classifying a poor
  connection; a slow server on a good connection keeps the green four-bar state
  and switches to patient waiting copy.
- `prefers-reduced-motion` removes the bar/entry animations and shortens
  transitions. All overlay CSS is namespaced under `.tf-loading*` in
  `loading.css`.