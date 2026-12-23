# MR Living Capital layered security-hardening design

Date: 2026-12-23
Status: Approved design, pending written-spec review

## Objective

Reduce unauthorized access, abuse and avoidable client-side risk while preserving the existing public website, blog, corridor research, PDF reports, English/Farsi behavior, native scrolling, cinematic scenes, social links, inquiry flow and legitimate search/AI discovery.

No design or approved-content changes are permitted. No honest implementation can guarantee absolute security or prevent copying of intentionally public content.

## Confirmed decisions

- Remove `/warroom/` from public hosting and the current public source tree while preserving a local copy outside the repository.
- Keep the main experience's protected `DigitalVeil` visual component unchanged; it is unrelated to the private War Room route.
- Allow search and answer-engine discovery while blocking documented training and bulk-content crawlers where operators honor `robots.txt`.
- Use layered repository, dependency and Cloudflare hardening rather than aggressive lockdown.
- Do not force-push, send real form submissions or publish if functional regressions remain.

## Current evidence and scope

The site is static production content served through GitHub Pages behind Cloudflare. HTTPS redirects correctly, TLS 1.3 is active, common sensitive paths return 404, no common credential patterns were found, and the homepage has a meta Content Security Policy without unrestricted inline scripts.

The private War Room currently exists as `public/warroom/index.html` and `docs/warroom/index.html` and returns HTTP 200. Its robots exclusion is not access control. Current dependency auditing reports advisories that require compatible upgrades and regression testing. Response-level HSTS, anti-framing and related hardening are incomplete. Cloudflare account protections have not yet been inspected.

The public repository and its existing history are outside the content-removal scope. Removing current files does not erase historical copies. No history rewrite or repository-visibility change is permitted in this release.

## Components

### 1. Private-content removal

- Create a local private archive outside the repository but inside the owner workspace.
- Preserve both War Room copies with before-and-after checksums.
- Remove the tracked public and production War Room files from the current tree.
- Remove War Room route references and crawler exclusions that advertise the path.
- Update security tests to require absence of the files and route rather than checking public War Room content.
- Leave `DigitalVeil`, all ten scenes and automatic MansionR assembly unchanged.
- After deployment, purge the removed route from Cloudflare cache and require HTTP 404.
- Do not restore the private route during ordinary functional rollback without explicit owner approval.

### 2. Dependency and build safety

- Start from the exact current `origin/main` parent and a clean tracked tree.
- Apply compatible security updates without `npm audit fix --force` and without adding heavy or unrelated dependencies.
- Review package and lockfile changes before building.
- If a required update would force a major migration or behavioral redesign, stop and report it rather than expanding scope.
- Run the production build and complete regression suite before deployment.

### 3. Cloudflare response hardening

Inspect and export existing relevant settings before creating any new rule. Prefer a new, separately identifiable response-header rule so it can be disabled for rollback without disturbing existing configuration.

Apply to the custom production hostname:

- `Strict-Transport-Security: max-age=31536000` without `includeSubDomains` or preload in this release.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=()`.
- `Content-Security-Policy: frame-ancestors 'none'; object-src 'none'` as an additive response policy.
- `X-Frame-Options: DENY` for legacy anti-framing behavior.

Do not add broad cross-origin isolation or a restrictive script policy globally without testing every static research page. The existing homepage meta CSP remains in force alongside the additive response policy.

### 4. Cloudflare abuse controls

- Review WAF managed rules, browser integrity checking, security level, rate limiting and bot-related settings.
- Prefer protections that target malicious or clearly abusive traffic rather than universal challenges.
- Do not enable aggressive bot blocking that could remove approved search or answer-engine discovery.
- Do not modify unrelated DNS, TLS, caching, account or billing settings.
- Do not assume Cloudflare can rate-limit submissions sent directly to Formspree; preserve the existing honeypot and verify the form path with mocked requests.
- Record account-level items that require owner action, such as MFA, separately from verified site controls.

### 5. Search and AI crawler policy

- Keep ordinary search crawling and the sitemap available.
- Before editing, verify current crawler names and semantics against official operator documentation.
- Allow documented search/answer-engine retrieval crawlers used for discovery and citations.
- Keep documented training and bulk-content crawlers blocked where supported.
- Remove obsolete War Room exclusions once the route is removed.
- Do not describe `robots.txt` as security, access control or a guarantee against scraping.

### 6. Deployment and rollback

- Use authenticated GitHub or browser access already authorized by the owner.
- Re-fetch and verify the remote parent immediately before release. Stop if it changed unexpectedly.
- Use one atomic, guarded release with package checksum, exact-tree verification and self-cleanup. No partial file-by-file deployment and no force-push.
- If Cloudflare access is unavailable, stop and request authorization rather than claiming that layer is complete.
- Keep rollback artifacts for the new Cloudflare rule and repository changes.
- Functional rollback must not force-push and must not automatically republish private content.

## Data flow and trust boundaries

Public visitors receive only intentionally public static pages, assets and reports. Inquiry data remains unused until a visitor submits the form; testing must intercept or mock Formspree traffic. Analytics and Formspree remain external trust boundaries. Cloudflare is the control point for custom-hostname response headers and traffic filtering. GitHub Pages remains the static origin.

The local private archive is not committed or included in the release package. No credentials, account tokens or Cloudflare secrets may be written into chat, the repository or release evidence.

## Verification requirements

Before deployment:

- Private files are absent from the tracked public tree and present only in the local archive.
- No unintended source, content or route changes remain in the diff.
- Production build succeeds.
- Existing full regression suite passes, including all scenes, bilingual behavior, native scrolling, reduced motion and automatic MansionR assembly.
- Security tests pass, including no exposed private route, no common credentials and correct crawler policy.

After deployment:

- `origin/main` matches the newly verified release tree.
- GitHub Pages completes successfully.
- `/warroom/` returns 404 and no private content is exposed.
- All 23 sitemap URLs return 200; blog, corridor and three eight-page PDF checks pass.
- Section 4 scrolling, large-laptop diagram, navigation, responsive profiles and reduced-motion checks pass.
- English/Farsi form validation and mocked submission pass without real submissions.
- Required response headers are present on the homepage, research pages, assets and error responses where applicable.
- Approved discovery crawlers remain allowed and selected training/bulk crawlers remain disallowed.
- Cloudflare changes match the reviewed configuration and no unrelated setting changed.

Report dependency advisories that remain, external platform limitations and the lack of physical-device/every-OS certification honestly. Do not promise invulnerability, scraping prevention, instant indexing or rankings.
