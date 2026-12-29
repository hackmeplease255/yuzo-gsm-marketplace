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

- `Preloader`, `MobileTabBar`, `ToolDock`, `HeroFan`, `HeroBoard`,
  `SocialProof`, `QuickOrderModal`, `ScanReveal`.