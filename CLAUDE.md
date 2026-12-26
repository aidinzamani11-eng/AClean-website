# CLAUDE.md — Frontend Website Rules

## Always Do First
- **Invoke the `frontend-design` skill** before writing any frontend code, every session, no exceptions.

## Reference Images
- If a reference image is provided: match layout, spacing, typography, and color exactly. Swap in placeholder content (images via `https://placehold.co/`, generic copy). Do not improve or add to the design.
- If no reference image: design from scratch with high craft (see guardrails below).
- Screenshot your output, compare against reference, fix mismatches, re-screenshot. Do at least 2 comparison rounds. Stop only when no visible differences remain or user says so.

## Local Server
- **Always serve on localhost** — never screenshot a `file:///` URL.
- Start the dev server: `node serve.mjs` (serves the project root at `http://localhost:3000`)
- `serve.mjs` lives in the project root. Start it in the background before taking any screenshots.
- If the server is already running, do not start a second instance.

## Screenshot Workflow
- Puppeteer is in this project's `node_modules`. Chrome is at `C:/Users/aidin/.cache/puppeteer/chrome/win64-148.0.7778.167/chrome-win64/chrome.exe`.
- For long pages, `node shot.mjs <url> <label> [width] slices` saves readable slices (use width 390 for mobile).
- **Always screenshot from localhost:** `node screenshot.mjs http://localhost:3000`
- Screenshots are saved automatically to `./temporary screenshots/screenshot-N.png` (auto-incremented, never overwritten).
- Optional label suffix: `node screenshot.mjs http://localhost:3000 label` → saves as `screenshot-N-label.png`
- `screenshot.mjs` lives in the project root. Use it as-is.
- After screenshotting, read the PNG from `temporary screenshots/` with the Read tool — Claude can see and analyze the image directly.
- When comparing, be specific: "heading is 32px but reference shows ~24px", "card gap is 16px but should be 24px"
- Check: spacing/padding, font size/weight/line-height, colors (exact hex), alignment, border-radius, shadows, image sizing

## How the site is built
- Static HTML on Vercel. Every page is `<folder>/index.html`.
- Shared styles: `/css/site.css`. Shared behaviour: `/js/site.js`. Fonts are self-hosted in `/fonts/` (Anton + Montserrat, the brand fonts).
- Header, footer, `<head>` assets and the quote form live in `/partials/`. Pages hold marker blocks (`<!-- @header --><!-- /@header -->` etc.). **Run `node build.mjs` after editing a partial, site.css or site.js.** It fills every page and stamps cache-busting hashes, and running it twice changes nothing.
- Do not add Tailwind, inline `<style>` blocks or per-page copies of the nav/footer.
- Quote forms POST to `/api/lead` (Flyra + Rotor) and redirect to `/thank-you/`, which fires the Ads conversion.
- Videos (VSLs) go in `/video/`. See `docs/VSL-scripts.md`.

## Brand Assets
- Always check the `brand_assets/` folder before designing. It may contain logos, color guides, style guides, or images.
- If assets exist there, use them. Do not use placeholders where real assets are available.
- If a logo is present, use it. If a color palette is defined, use those exact values — do not invent brand colors.

## Design rules (owner's request: nothing that looks vibe-coded)
- **Banned:** purple/blue gradients, any gradient or gradient text, glow effects, frosted glass / backdrop-blur, pill buttons, big rounded corners (max 3px), bento grids, floating 3D shapes, thin outline icon sets, oversized headlines, stacked decorative shadows, grain overlays, emoji, generic stock photos, Inter.
- **Colours:** brand only. Black #000, white, rinse #EDF1EA for alternate sections, green #4CBB17 as solid fills with black text, green-ink #2C7A0A for green text on white, lime #8DFF4F only as small marks on black.
- **Type:** Anton for H1/H2 only, at restrained sizes. Montserrat for everything else. No single word coloured differently in a headline, no ALL-CAPS eyebrow labels, no "→" on buttons.
- **Photos:** real AClean job photos only.
- **Animations:** only `transform` and `opacity`, never `transition-all`. Respect reduced motion.
- **Interactive states:** every clickable element needs hover, focus-visible and active states.
- **Rhythm:** vary section backgrounds (white / rinse / black / one green quote band). Don't repeat the same background on every section.

## Hard Rules
- Do not add sections, features, or content not in the reference
- Do not "improve" a reference design — match it
- Do not stop after one screenshot pass
- Do not use `transition-all`
- Keep FAQ schema (JSON-LD) identical to the visible FAQs on each page
- Business NAP: Chilliwack HQ, (236) 473-1857, info@goaclean.com on every page
