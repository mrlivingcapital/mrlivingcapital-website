# MR Living Capital — Cinematic Walkthrough

**Release date:** 2026-12-16

**Source repository:** `mrlivingcapital/mrlivingcapital-website`

**Production:** `https://mrlivingcapital.com` through the repository’s GitHub Pages `docs/` output

The approved homepage is a ten-scene, Founder-first experience with native vertical scrolling, English and Farsi content, responsive architectural scenes, local Decision Lab calculations, private inquiry conversion paths and preserved static research routes. Reduced-motion visitors receive composed static frames. Personal biographies, contact details and professional credentials are limited to explicitly approved information.

The working source retains the original renderer separately. The approved cinematic experience is available during development with `?cinematic-review=1`; the production package enables that approved experience at the root URL.

## Run locally

```bash
npm ci
npm run dev
```

Open the approved experience at `http://localhost:5173/?cinematic-review=1`. Add `&lang=fa` for Farsi or `&metropolis=aurora` to select the alternate geometry. Neo Oasis geometry with the Aurora palette is the default.

## Production build and verification

```bash
npm run lint
npm run build
npm run preview
```

The production output is generated in `dist/`. Existing static documents and deployment files are copied into that output, including `CNAME`, `robots.txt`, `sitemap.xml` and `llms.txt`. The verified output is synchronized to `docs/` for GitHub Pages.

Browser regression suites use the installed Chromium executable and a software WebGL renderer:

```bash
npx playwright test
```

Representative checks cover all ten scenes, direct hashes, native wheel/touch/keyboard navigation, English and Farsi layouts, reduced motion, responsive overflow, MansionR assembly, Decision Lab calculations, form validation, conversion links, social destinations, privacy, content security and static research routes.

## Experience structure

1. Founder letter
2. Neo Oasis / Aurora architecture
3. Investor intelligence
4. Five intelligence layers
5. Market intelligence
6. Investment Decision Lab
7. Allocation corridors
8. MansionR
9. Let’s Talk and common questions
10. Private inquiry

The architectural scenes use seeded procedural geometry, merged and instanced meshes, demand rendering and responsive framing. MansionR assembles automatically after model readiness and does not capture page scrolling. Desktop orbit controls are optional; mobile scrolling remains native.

## Preserved routes

- `/blog/`
- `/farsi/` and `/fa/`
- `/corridors/`
- `/deals/`
- `/london/`
- `/toronto/`
- `/off-plan/`
- `/warroom/`

## Market ledger

The current ledger uses the latest complete month available on 16 December 2026:

- **AED 31.603 billion** across **10,423** DLD Sales-group registrations from 1–30 November 2026.
- **AED 3.03 million** average sale value, reported **3.7% higher** than October.
- **61.1% Ready** and **38.9% Off-Plan** shares of sales value.

The dataset covers all property types, including homes, land, buildings and commercial assets. Mortgages and gifts are excluded. Average sale value is mix-sensitive and is not a home-price index. Registration dates can differ from agreement dates, and DLD may revise records.

Sources:

- DubaiHaus DLD record methodology: https://www.dubaihaus.com/en/blog/dubai-property-market
- Arabian Business monthly comparison: https://www.arabianbusiness.com/abnews/dubai-real-estate-november-2026

Clearly dated historical articles remain historical research and are not presented as the latest ledger.

## Data and privacy boundaries

- Architectural charts and diagrams are illustrative, not live market feeds.
- Decision Lab results are local educational scenarios, not financial advice or automated valuations.
- The website does not publish Masoud’s direct email address or personal phone number. Contact routes use the private inquiry form and `@mrlivingcapital` social destinations.
- WhatsApp’s public business profile can independently display the account’s phone number and username. Website cleanup cannot remove information exposed by WhatsApp itself; a dedicated business number is required if that number must remain private.
- Existing Formspree forms remain in source. Browser tests intercept submissions; no real inquiry is sent during testing.
- Google Analytics loads only on the approved production hostnames.

## Known limitations

- Representative browser viewports are tested, not every physical device, browser or operating system. Final physical-device checks should include current iPhone Safari, Android Chrome, iPad Safari and desktop Safari/Firefox/Edge.
- Software-GPU performance is not a substitute for hardware-GPU frame-rate certification. Reduced-motion and non-WebGL fallbacks preserve access to essential content.
- The shared Three.js chunk exceeds Vite’s 500 kB advisory threshold; it is lazy-loaded and the production build succeeds.
- Configure real HTTP security headers at the host, including framing protection. Meta tags are not substitutes for response headers.
