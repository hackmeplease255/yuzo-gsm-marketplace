# YUZOFASTERUNLOCKER — GSM Services Marketplace

## Reference review (all 8 PDF pages)

| Page | What it shows | Reproduce as |
|---|---|---|
| 1 | Full homepage: navy hero ("GSM server to order your services online"), gold "Order now" + ghost "Browse services", TZS/country flags row, 3 tilted floating product cards with dot carousel; "Our picks" (3 banner cards: UnlockTool / Chimera / Rentals, each listing 3 products with time + green price pill); "Most ordered" 4x2 ranked grid (gold rank badge, product image on navy tile, category, delivery time, price pill); "Choose your service type" 4 cards; "Latest services" grid with NEW badges; footer "Your GSM tools" pill strip, 4 columns (Contact, Quick access, Account, Legal), language links; floating assistant button | Homepage, same order and card styles |
| 2 | My orders: grouped by day (Today / Yesterday / date + count), rows with logo, name, #id + time, RENTAL/SERVER tag, live "10h 39m until 02:39", "Ended at … Rent again", Under claim / Success / Rejected + Refunded; side menu "My space" | Orders page with day grouping, live countdowns |
| 3 | Order-tracking panel: count, "1 in claim" block, Last 24 hours, Today/Yesterday lists with remaining time and "Rent again", My orders / Close buttons | Animated tracking modal/drawer |
| 4 | Header account dropdown: Dashboard, My profile, My invoices, My orders, Referral, Add balance (TZS), Logout | Account dropdown |
| 5 | Dashboard (mobile): balance card, locked, total receipts, 14-day chart, status counts | Responsive dashboard |
| 6 | Referral card: empty state, Copy link, WhatsApp share | Referral page |
| 7 | Mobile drawer: avatar, balance, Services, My account links, Add balance, Logout, language, theme toggle | Mobile slide-out menu |
| 8 | Full dashboard: tab pills, navy balance hero with chart, Recent orders with status counts + status chips + reorder icon, Success rate bar (92%), Movements, Reseller API card, Invite friends card | Dashboard page |

Observed style: navy hero/footer with subtle circuit pattern, light blue-white page background, white rounded cards with soft shadows, gold primary buttons, green price pills, compact bold sans type. Animations aren't visible in static screenshots; the motion described below is my design choice, not something copied from the pages.

## Brand
- Wordmark: YUZO (electric blue, dominant) + FASTER (gold) + UNLOCKER (white), with an unlock-padlock/circuit mark. Variants: horizontal, compact icon, favicon, footer, monochrome (as SVG).
- Colours from the brief (navy #071B3D/#06152D, blues #1764D8/#2878F0, gold #FFBE38, bg #F3F7FF, success #0A9365, error #DC3545); Plus Jakarta Sans headings, Inter body. Light + dark theme.
- Product images: generated original artwork for each tool (no copied logos).

## Pages
- Home: sticky nav with dropdowns, language/currency/theme, balance pill; hero with letter-by-letter headline, parallax/tilt floating cards, particles, circuit lines; Explore services; Our picks; Most popular (ranked); 4 categories; Freshly added (NEW).
- Services catalogue (filter by category, search) + service detail page with order form (IMEI/serial field where needed).
- Auth: register, login, forgot password, reset password, logout.
- Dashboard: Welcome back, animated stat counters, 14-day chart, recent orders, success rate, movements, referral and reseller cards.
- My orders: status filters, search, sort, day grouping, live rental countdown, tracking modal (Rent again / View my orders / Close / Contact support), claim info.
- Wallet / Add balance: balances, deposit amount, method (mobile money M-Pesa/Tigo Pesa/Airtel Money, bank transfer — configurable), instructions, transaction reference, submit; history.
- Transactions, Profile (avatar, details, password change, language/currency/theme), Referral (link, copy, WhatsApp, stats, history), Support (WhatsApp, email, tickets, FAQ), Legal pages (terms, privacy, refund, delivery).
- Footer as in reference, floating WhatsApp button with pulse, toasts.
- Fully responsive: drawer on mobile, tables become cards, checked at 320 → 2560px widths.

## Money and orders (important)
- Deposits are submitted as "pending review"; balance increases only when an admin approves it. No fake "payment successful".
- Placing an order deducts balance on the server; users can never change balances or statuses themselves.
- Admin page to approve deposits, update order status (processing, success, rejected → auto refund), and manage services/prices.
- Fulfilment of real tool licences is manual by admin (no supplier API connected).

## Technical details
- Project is TanStack Start + React + TypeScript + Tailwind v4 (file routes, not React Router); add framer-motion, recharts, lucide.
- Lovable Cloud: auth (email/password), tables: profiles, user_roles, categories, services, orders, rental sessions (expires_at), wallet_transactions, deposit_requests, referrals, support_tickets, notifications. RLS per user; admin via user_roles + has_role(). Balance changes only through security-definer functions (place_order, approve_deposit, refund_order).
- Seed realistic GSM services with TZS prices from the reference catalogue (UnlockTool, Chimera, TSM, DFT Pro, Phoenix, AMT, Cerberus, Fenix, etc.).
- Contact details (WhatsApp number, email, hours) kept in one settings config with placeholders until provided.
- Per-route head() meta, sitemap, robots, reduced-motion support.

## Build order
1. Design tokens, logo set, layout (nav, drawer, footer).
2. Cloud setup, schema, seed data, auth.
3. Homepage + catalogue + service detail/order.
4. Dashboard, orders, tracking modal, wallet, transactions.
5. Profile, referral, support, legal, admin.
6. Responsive + browser checks at all widths.

## Open items
- Real WhatsApp number, support email and payment instructions (till/bank numbers).
