# Marco Ng — Portfolio

A personal portfolio for **Marco Ng**, a medical writer who specialises in promotional and educational content for healthcare professionals (HCPs).

The site is a single-page React application with an interactive 3D hero, scroll-driven animations, and purpose-built sections that reframe a traditional developer portfolio around medical communications. Motion is used deliberately and respects the visitor's reduced-motion preference throughout. The **For Fun** link in the footer opens the arcade. **Crownpaw Grand Prix** is playable. **The Last Lantern** and **Cell Sentinels** are in progress.

Live site: https://marco-ng.com/

## Highlights

- **Interactive 3D hero** — a DNA-helix scene (React Three Fiber) with a rotating headline and an experience strip above “See my work”. The figures count up once on entry, or display immediately with reduced motion.
- **Purpose-built content sections** with a consistent type scale and alternating background bands for a clear reading rhythm.
- **For Fun** has three illustrated posters. Crownpaw Grand Prix has a gameplay trailer and supports keyboard, touch and controller input.
- **Accessible & responsive** — honours `prefers-reduced-motion`, keyboard-focusable, anchor-aware navigation, and mobile-friendly layouts.

## Sections

- **Hero** — a 3D DNA-helix scene with a rotating headline and an animated stats counter.
- **Work** — case-study cards for selected deliverables (detail aids, reminder cards), colour-coded by therapeutic area.
- **Drug Product Experience** — an infinite marquee of products worked on, grouped by therapeutic area.
- **Data Distilled** — trial readouts condensed into a single clinician-facing takeaway, with count-up figures, arm-comparison bars, and referenced footnotes.
- **Kinesin divider** — a decorative kinesin-walking-a-microtubule animation (poke it for a reaction).
- **Contact** — a working contact form (Web3Forms) plus direct contact details, and the footer's game launcher.

## Private medical portfolio

The direct-link-only `/medical-portfolio` route is intentionally absent from the navbar, homepage, footer and sitemap. It uses a server-side password gate, not a public `VITE_*` password. After authentication, a responsive, filterable PDF gallery shows private cover previews and view/download controls. Real catalog and assets stay outside this repository: production uses private Supabase Storage, with authenticated previews and sixty-second signed PDF links; development can use a private local directory. Cloud logins use a shared, service-role-only rate limiter. Local sample storage is **not uploaded by a Git/Vercel deployment**. See [setup, security boundaries and tests](docs/medical-portfolio.md) before deployment or adding work samples.

## For Fun

Open `/fun` for the racing ticket and trailer. The hub loads the posters first. The trailer, game engines and MetaMask wallet load on demand. The two games in development have direct local routes for playtesting.

| Game | How to play | Keyboard defaults |
| --- | --- | --- |
| **Crownpaw Grand Prix**<br>`/fun/crownpaw-grand-prix` | Pick one of seven drivers and one of seven vehicles for a six-racer field in [Crownpaw Kingdom](arcade/docs/Long-Dog-Grand-Prix/CROWNPAW.md). Choose a standard race, expert race or solo time trial. WebGL 2 required. | W / ↑ to drive, S / ↓ to reverse, H to brake. Steer with A / D or ← / →. Hold Space in a turn and release to boost. E uses an item. R recovers. In flight, press W again to dive or S to lift. |
| **The Last Lantern** · In progress<br>`/fun/last-lantern` | Carry a flame across twelve rooftops and temple stages. Throw light back through the knots, counter attacks, find memories and replay for time. | A / D to move, Space to jump, J to strike or parry, K to place or recall light, Shift to dash |
| **Cell Sentinels** · In progress<br>`/fun/cell-sentinels` | Place Sentinels and guard the heart through 15 waves on Capillary Crossing. | See the [control guide](arcade/docs/QA/CELL-SENTINELS.md) |

On desktop, the kart waits for you to accelerate. Release the accelerator to coast. On a phone, touch the left half to set the joystick centre and slide sideways to steer. Lift and touch again to move the centre. Use your other thumb for Drift, Brake and Item. In Settings, turn off Auto-accelerate to add a Gas button or choose Touch steering → Arrows for fixed controls. P or Escape pauses the race. See the [driving guide](arcade/docs/Long-Dog-Grand-Prix/CROWNPAW.md#drive) for remapping, gliding and controller input.

Previous racing links at `/fun/long-dog-grand-prix` keep the selected driver, vehicle and glider. The save ID remains unchanged. The optional support link uses a hosted Stripe Payment Link.

The **Account** panel shows progress and allows a confirmed reset of one game. Each player has a separate record on this device. With [optional Supabase accounts](#optional-accounts-cloud-saves--the-coffee-button), The Last Lantern syncs stages across devices through the existing `game_saves` table. Settings, ghosts, the three Crownpaw bests and Cell Sentinels results stay on this device. Retired racing records are left untouched.

Under **Account → History**, Immune Defense and Microwell are available as read-only records. Open the **Rewards** chest beside **Account** to connect MetaMask or check a legacy claim. The [wallet](docs/web3-setup.md) also remains available from History. Only the two earlier games qualify. No arcade title generates token rewards. See [continuity tests](arcade/docs/QA/CONTINUITY.md).

For the production board, design notes, source recipes and QA evidence, start with [the arcade handbook](arcade/docs/START-HERE.md).

## Easter eggs

- **Tab title** — switch away from the tab and the browser title changes to a cheeky line ("👀 The kinesin misses you"), restored on return.
- **Kinesin divider** — clicking the walking kinesin triggers a speech-bubble complaint.
- **For Fun footer** — with motion enabled, poke the baby kinesin for a reply or tap its left portal to send out another.

## Tech stack

- **React 19** + **Vite 8** — UI and build tooling.
- **Tailwind CSS v4** for the portfolio. The arcade uses scoped styles loaded with each route.
- **GSAP** (`@gsap/react`, `ScrollTrigger`) — entrance and scroll-driven animations.
- **React Three Fiber** for the portfolio helix and **Three.js** directly for driving.
- **Phaser 3** with Canvas for The Last Lantern. **Web Audio** for music, effects and ambience.
- **react-responsive** for the hero's media queries.
- **React Router** for portfolio and game routes.
- **Supabase** for optional accounts, history and progress sync.
- **Web3Forms** — serverless contact-form submissions (no backend required).

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) ≥ 20.19 (or ≥ 22.12), as required by Vite 8
- npm (bundled with Node)

### Installation

```bash
git clone https://github.com/yautin/portfolio_website.git
cd portfolio_website
npm install
```

### Development

```bash
npm run dev
```

Then open the local URL printed in the terminal (default: `http://localhost:5173`).

## Scripts

| Command           | Description                                        |
| ----------------- | -------------------------------------------------- |
| `npm run dev`     | Start the Vite dev server with hot-module reload   |
| `npm run build`   | Build the production bundle to `dist/`             |
| `npm run preview` | Serve the production build locally                 |
| `npm run lint`    | Run ESLint over the project                        |
| `npm run typecheck` | Check Web3 and arcade TypeScript |
| `npm test` | Run the host unit tests |
| `npm run arcade:test` | Run game, archive and persistence tests |
| `npm run test:e2e` | Run Playwright against the loopback test server |
| `npm run arcade:assets -- --check` | Verify game assets against the register |

## Project structure

```
arcade/
  apps/              Foyer, title menus and local developer playground
  packages/          Game simulations, renderers, audio, shared UI and input
  tools/             Blender export, trailer capture and production board
  tests/             Deterministic drivers, timing and record tests
  docs/              Design documents, QA evidence, asset register and tasks
public/
  images/            Portfolio icons and section art
  arcade/            Optimized art, models, fonts, licences and racing trailer
src/
  components/        Site components and the hero scene
  sections/          Portfolio sections
  fun/               Account, history, sync and route integration
  web3/              Optional wallet for the two earlier games
  constants/         Portfolio content and contact links
  styles/            Portfolio theme and presentation
  Root.jsx           React Router entry
supabase/
  schema.sql         game_saves table and policies
tests/
  e2e/               Browser tests with local public and private fixtures
```

## Editing content

Nearly all site copy and data live in **`src/constants/index.js`**, so most updates are made there rather than in the components:

- `navLinks` — navigation items
- `words` / `counterItems` — hero rotating words and stats
- `workProjects` — Work case studies (title, therapeutic area, accent colour, tags)
- `drugProducts` / `drugAreaColors` — the drug marquee and its per-area colours
- `dataDistillExamples` — Data Distilled rows, including per-row `footnotes` and `citation`
- `contactEmail`, `contactLinks`, `web3formsKey` — contact details and form key
- `supportUrl` — Stripe Payment Link for the `/fun` "Buy me a coffee" button (empty = hidden)

The featured course is defined in [course.ts](arcade/packages/long-dog-grand-prix/crown/course.ts) and its art is built in [the course workshop](arcade/tools/crown/build.ts). Lantern stages are defined in [chapters.ts](arcade/packages/last-lantern/chapters.ts). Each has a documented verification path in [arcade/docs](arcade/docs/START-HERE.md).

> **Note:** the trial figures in `dataDistillExamples` are illustrative placeholders and should be verified against the primary publications before publishing.

## Contact form

The contact form submits via [Web3Forms](https://web3forms.com). Set the access key as **`VITE_WEB3FORMS_KEY`** in `.env.local` and in Vercel → Environment Variables. If no key is configured, the form gracefully falls back to opening a pre-filled draft in the visitor's email client.

The key is unavoidably public (the browser posts it directly), but it lives in the environment rather than in source so it can be **rotated without a commit** — which matters, because a key committed to a public repo stays readable in git history forever. Two further mitigations are in place: restrict the key to your domain in the Web3Forms dashboard, and the form carries an off-screen `botcheck` honeypot that Web3Forms rejects server-side.

## Optional: accounts, cloud saves & the coffee button

The `/fun` hub works with no setup (local saves only). To enable **accounts + cross-device cloud saves**, provision a free [Supabase](https://supabase.com) project — the site stays a static deploy; Supabase is the managed backend.

1. **Create the project** — supabase.com → *New project*. From *Project Settings → API*, copy the **Project URL** and **anon public key**.
2. **Create the table** — *SQL Editor → New query*, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and run it. This creates the `game_saves` table with row-level security so each user can only read/write their own saves.
3. **Set env vars** — copy `.env.example` to `.env.local` and fill in:
   ```
   VITE_SUPABASE_URL=https://<your-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your-anon-key>
   ```
   Add the same two variables in **Vercel → Project → Settings → Environment Variables** for production. (The anon key is safe to expose — RLS restricts every request to the signed-in user.)

   The full set of client env vars — all optional except the two above, and all documented in [`.env.example`](.env.example):

   | Variable | Purpose |
   |---|---|
   | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | accounts + cloud saves |
   | `VITE_WEB3FORMS_KEY` | contact form (see [Contact form](#contact-form)) |
   | `VITE_REWARD_TOKEN_ADDRESS` | `$CULT` token address — configures the legacy Rewards chest alongside the functions URL |
   | `VITE_REWARD_FUNCTIONS_URL` | override for the edge-function base URL; defaults to `${VITE_SUPABASE_URL}/functions/v1` |

   Vite inlines these at **build** time, so changing one in Vercel requires a redeploy, not just a restart.
4. **Redirect allow-list** — in *Supabase → Authentication → URL Configuration*, set **Site URL** to `https://marco-ng.com` and add both `http://localhost:5173/fun` and `https://marco-ng.com/fun` to the **Redirect URLs** allow-list. (These are the app's own post-auth destinations — distinct from Google's redirect URI in the next step.)

5. **Enable Google sign-in** (optional) — this trips people up because *two different* redirect settings are involved:
   - **Google Cloud Console** (*APIs & Services → Credentials →* your OAuth 2.0 Client): under **Authorized redirect URIs**, add exactly
     `https://<your-ref>.supabase.co/auth/v1/callback`
     This is the URI Google redirects to (Supabase's callback, **not** your `/fun` page) — omitting it is what causes `Error 400: redirect_uri_mismatch`. It must be an exact match; easiest to copy from Supabase's Google-provider page ("Callback URL").
   - **Supabase** (*Authentication → Providers → Google*): paste the **Client ID + secret** from that *same* OAuth client (a mismatch between the branded/edited client and the one Supabase uses is the #1 cause of lingering issues).
   - **Consent-screen wording** (*Google Cloud → OAuth consent screen*): the **App name** controls the "Sign in to continue to …" text and must be set on the *same project* as the OAuth client; publish the app (basic email/profile scopes need no verification).

Without Supabase configuration, the panel shows guest records and device history. The sign-in controls stay hidden.

### Stripe — payments & invoicing (hosted surfaces only)

The site's Stripe integration uses **Stripe-hosted pages** — no Stripe API keys, stripe-js or payment server. The medical-portfolio gate has a separate Node function; it does not process payments. **No secret key must ever enter this repo**; any future custom checkout would require its own securely configured payment backend.

**"Buy me a coffee" (the `/fun` button):**

1. Stripe Dashboard (start in **test mode**) → *Product catalog → + Add product* — e.g. "Coffee ☕", pricing **"Customers choose what to pay"**, currency HKD.
2. *Payment Links → + New* from that product; enable the payment methods you want (cards, Alipay, etc.); copy the `https://buy.stripe.com/…` URL.
3. Paste it into `supportUrl` in [`src/constants/index.js`](src/constants/index.js) — the ☕ button on `/fun` appears automatically (hidden while the URL is empty).
4. Verify with test card `4242 4242 4242 4242`, then recreate/switch the link in live mode and swap the URL.

**Invoicing clients (no website involvement):** invoices are a Stripe Dashboard workflow — *Customers → + Add* (client + billing email), then *Invoices → + Create* (line items such as "Medical writing — detail aid, 8-panel", payment terms, memo) → **Send**. Stripe emails a hosted invoice page that accepts card/bank payment, tracks paid/overdue status, and sends reminders. Set your logo and brand colour under *Settings → Branding* so invoices match the site. A per-paid-invoice fee applies (see [stripe.com/pricing](https://stripe.com/pricing)).

## Accessibility & performance

- Animations (scroll reveals, the drug marquee, count-ups, and the kinesin animation) are disabled or reduced when the visitor has **`prefers-reduced-motion`** enabled, and anchored navigation accounts for the fixed navbar so section headings are never obscured.
- The hub, title screens and game engines are loaded independently. The homepage does not request game assets.
- SPA routing uses [`vercel.json`](vercel.json) rewrites so deep links like `/fun` resolve to the app on refresh.

## Security

- [`vercel.json`](vercel.json) ships hardened response headers: a **Content-Security-Policy** (self-only scripts + the hashed inline theme script; Supabase/Web3Forms allow-listed for `connect-src`; `frame-ancestors 'none'`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and a minimal `Permissions-Policy`.
- **CSP hash maintenance:** if the inline theme script in [`index.html`](index.html) is ever edited, recompute its hash and update the CSP:
  ```bash
  npm run build && node -e "const c=require('crypto'),h=require('fs').readFileSync('dist/index.html','utf8');const m=[...h.matchAll(/<script(?![^>]*src=)([^>]*)>([\s\S]*?)<\/script>/g)].filter(x=>!/ld\+json/.test(x[1]));m.forEach(x=>console.log('sha256-'+c.createHash('sha256').update(x[2]).digest('base64')))"
  ```
- No secret keys exist anywhere in the repo: Supabase uses the public anon key gated by **row-level security**, Stripe runs entirely on hosted Payment Links / dashboard invoicing, and Web3Forms' access key is public by design. `.env*` files are gitignored (`.env.example` excepted).
- Headers only apply on Vercel — `npm run preview` serves without them, so verify the CSP on a preview deployment after significant changes.

## Deployment

The frontend build in `dist/` is static, but the private medical portfolio also requires the Node function at `api/medical-portfolio.js`. **Deploy the project to Vercel, not just the `dist/` folder**, and set `PORTFOLIO_PASSWORD` and `PORTFOLIO_SESSION_SECRET` as server-only environment variables. Follow the [medical-portfolio release checklist](docs/medical-portfolio.md#production-release-requirements), including durable login throttling and HTTPS verification. A static-only host (such as GitHub Pages) cannot run this gate without a separately deployed backend.

```bash
npm run build
```

## License

This project is for personal portfolio use. All rights reserved.
