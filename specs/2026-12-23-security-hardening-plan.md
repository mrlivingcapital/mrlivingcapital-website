# MR Living Capital Security Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove private content, patch dependencies, preserve discovery-only AI access, add safe Cloudflare protections, and publish a fully regressed static website without changing its design or public journeys.

**Architecture:** Keep the existing React/Vite static site and GitHub Pages deployment. Make privacy, crawler and dependency changes in the repository; apply additive response headers and conservative abuse controls through Cloudflare; deploy only after local and live preflight checks pass.

**Tech Stack:** React 19, TypeScript, Vite 7, Playwright, GitHub Pages, Cloudflare Rulesets and zone security settings.

## Global Constraints

- No force-push, partial file-by-file deployment, real form submissions or public credentials.
- Preserve all ten scenes, English/Farsi behavior, native scrolling, reduced-motion frames, automatic MansionR assembly and the protected `DigitalVeil` component.
- Do not redesign the website or reopen approved content decisions.
- Preserve all 23 sitemap URLs, the blog index and articles, and all three eight-page PDF reports.
- `/warroom/` must be removed from current public source and production while a checksummed local archive remains outside the repository.
- Allow documented discovery crawlers; block selected training and bulk crawlers. Never describe `robots.txt` as security.
- Stop on unexpected remote-parent changes or failed regression checks. Never claim absolute security.

---

### Task 1: Remove the private War Room safely

**Files:**
- Create outside repository: `../private-security-archive/public/warroom/index.html`
- Create outside repository: `../private-security-archive/docs/warroom/index.html`
- Delete after archiving: `public/warroom/index.html`
- Delete after archiving: `docs/warroom/index.html`
- Modify: `README.md`
- Modify: `public/robots.txt`
- Modify: `docs/robots.txt`
- Test: `tests/content-security-hardening.spec.ts`

**Interfaces:**
- Consumes: current tracked War Room files and existing `read`/`existsSync` test helpers.
- Produces: a public tree with no War Room route and a local archive for owner-only retention.

- [ ] **Step 1: Add the failing privacy regression test**

Append to `tests/content-security-hardening.spec.ts`:

```ts
test('private War Room content and route references are absent', () => {
  for (const path of ['public/warroom', 'docs/warroom']) {
    expect(existsSync(new URL(`../${path}`, import.meta.url)), path).toBe(false)
  }
  expect(read('README.md')).not.toContain('/warroom/')
  for (const path of ['public/robots.txt', 'docs/robots.txt']) {
    expect(read(path)).not.toMatch(/warroom/i)
  }
})
```

Also remove the obsolete assertion that reads `public/warroom/index.html` from the AI-facing wording test.

- [ ] **Step 2: Verify the new test fails before removal**

Run:

```bash
npx playwright test tests/content-security-hardening.spec.ts --config=playwright.config.ts --grep 'private War Room'
```

Expected: FAIL because both War Room directories still exist.

- [ ] **Step 3: Archive and remove the private files**

Run from the repository root:

```bash
archive='../private-security-archive'
mkdir -p "$archive/public" "$archive/docs"
shasum -a 256 public/warroom/index.html docs/warroom/index.html > "$archive/SHA256SUMS.before.txt"
mv public/warroom "$archive/public/warroom"
mv docs/warroom "$archive/docs/warroom"
(
  cd "$archive"
  shasum -a 256 public/warroom/index.html docs/warroom/index.html > SHA256SUMS.after.txt
)
diff -u "$archive/SHA256SUMS.before.txt" "$archive/SHA256SUMS.after.txt"
```

Expected: checksums match; the two repository directories no longer exist. Remove the exact `- `/warroom/`` route line from `README.md` and every `/warroom/` exclusion from both robots files.

- [ ] **Step 4: Verify the privacy test passes**

Run:

```bash
npx playwright test tests/content-security-hardening.spec.ts --config=playwright.config.ts --grep 'private War Room'
```

Expected: 1 passed.

- [ ] **Step 5: Commit the privacy change**

```bash
git add README.md public/robots.txt docs/robots.txt tests/content-security-hardening.spec.ts public/warroom docs/warroom
git commit -m 'security: remove private workroom from public tree'
```

### Task 2: Implement discovery-only AI crawler policy

**Files:**
- Modify: `public/robots.txt`
- Modify: `docs/robots.txt`
- Test: `tests/content-security-hardening.spec.ts`

**Interfaces:**
- Consumes: Task 1 robots files without War Room rules.
- Produces: explicit allow groups for discovery and disallow groups for selected training/bulk crawlers.

- [ ] **Step 1: Add the failing crawler-policy test**

Append:

```ts
test('robots allow discovery and block selected training crawlers', () => {
  const discovery = ['OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User']
  const restricted = ['GPTBot', 'Google-Extended', 'anthropic-ai', 'Claude-Web', 'ClaudeBot', 'CCBot', 'AhrefsBot', 'SemrushBot']
  for (const path of ['public/robots.txt', 'docs/robots.txt']) {
    const robots = read(path)
    for (const agent of discovery) expect(robots).toMatch(new RegExp(`User-agent: ${agent}\\nAllow: /`))
    for (const agent of restricted) expect(robots).toMatch(new RegExp(`User-agent: ${agent}\\nDisallow: /`))
    expect(robots).toContain('Sitemap: https://mrlivingcapital.com/sitemap.xml')
  }
})
```

Run the new test and expect FAIL because several explicit discovery groups are missing.

- [ ] **Step 2: Write the verified robots policy**

Write both robots files with:

```text
# MR Living Capital — crawler preferences
# Search and answer-engine discovery is welcome; selected training and bulk crawlers are restricted.
User-agent: *
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: GPTBot
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: Claude-Web
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: AhrefsBot
Disallow: /

User-agent: SemrushBot
Disallow: /

Sitemap: https://mrlivingcapital.com/sitemap.xml
```

- [ ] **Step 3: Verify both robots files**

Run the full security spec:

```bash
npx playwright test tests/content-security-hardening.spec.ts --config=playwright.config.ts
```

Expected: all tests pass.

- [ ] **Step 4: Commit**

```bash
git add public/robots.txt docs/robots.txt tests/content-security-hardening.spec.ts
git commit -m 'security: separate AI discovery from training crawlers'
```

### Task 3: Apply compatible dependency security updates

**Files:**
- Modify: `package-lock.json`
- Modify only if npm selects a compatible direct-version update: `package.json`

**Interfaces:**
- Consumes: the dry-run-compatible updates including React Router 7.18.8, Vite 7.3.8, cross-spawn 7.1.2 and typescript-eslint 8.77.0.
- Produces: a rebuilt dependency tree with no forced major migration.

- [ ] **Step 1: Apply the non-forced update**

```bash
npm audit fix --no-fund
```

Expected: compatible updates are installed without `--force`; the final audit reports zero known advisories. If npm proposes a major migration or leaves an advisory, stop and inspect rather than forcing.

- [ ] **Step 2: Inspect the diff and audit both trees**

```bash
git diff -- package.json package-lock.json
npm audit
npm audit --omit=dev
```

Expected: no unrelated dependency additions and zero reported vulnerabilities. If a residual advisory is reported, document it and do not claim a clean audit.

- [ ] **Step 3: Build and test**

```bash
npm run build
npx playwright test --config=playwright.config.ts
```

Expected: build exits 0 and all tests pass with zero failures.

- [ ] **Step 4: Commit dependency and generated production changes**

```bash
git add package.json package-lock.json docs public tests
git commit -m 'security: apply compatible dependency updates'
```

### Task 4: Add Cloudflare response headers and conservative protections

**Files:**
- Create outside repository: `../cloudflare-security-backup.json`
- No repository files unless a documented configuration note is later required.

**Interfaces:**
- Consumes: authenticated Cloudflare MCP access and the zone for `mrlivingcapital.com`.
- Produces: an additive `mrlc-security-baseline` response-header rule and reviewed security settings.

- [ ] **Step 1: Authenticate and discover exact APIs**

Connect the official Cloudflare MCP, then use its `search` capability for zone lookup, zone settings, `http_response_headers_transform`, and managed rules. Confirm token verification with `GET /client/v4/user/tokens/verify`. Do not guess endpoint shapes.

- [ ] **Step 2: Back up current configuration**

Read the current zone settings, existing response-header phase ruleset and relevant WAF configuration. Save the returned configuration without tokens to `../cloudflare-security-backup.json`. Stop if zone identity is ambiguous.

- [ ] **Step 3: Add or update only the named response-header rule**

Preserve every existing rule and add a rule with this exact payload semantics to the zone `http_response_headers_transform` phase:

```json
{
  "ref": "mrlc_security_baseline",
  "description": "MR Living Capital additive security headers",
  "expression": "true",
  "action": "rewrite",
  "action_parameters": {
    "headers": {
      "Strict-Transport-Security": {"operation": "set", "value": "max-age=31536000"},
      "X-Content-Type-Options": {"operation": "set", "value": "nosniff"},
      "Referrer-Policy": {"operation": "set", "value": "strict-origin-when-cross-origin"},
      "Permissions-Policy": {"operation": "set", "value": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=()"},
      "Content-Security-Policy": {"operation": "set", "value": "frame-ancestors 'none'; object-src 'none'"},
      "X-Frame-Options": {"operation": "set", "value": "DENY"}
    }
  }
}
```

If the phase ruleset does not exist, create a zone ruleset with `kind: "zone"`, `phase: "http_response_headers_transform"` and this rule. If it exists, update the complete ruleset while preserving existing rules.

- [ ] **Step 4: Apply only conservative zone protections**

Set `browser_check` to `on` and `security_level` to `medium` if they are not already at those values. Review managed WAF rules and enable the standard Cloudflare managed ruleset only if the account supports it and existing custom behavior can be preserved. Do not enable Bot Fight Mode, universal challenges or broad rate limits in this release.

- [ ] **Step 5: Verify live headers and current-site behavior before repository deployment**

Check `/`, `/blog/`, `/corridors/dubai/`, the current JavaScript asset and a missing URL. Require all six headers on HTML and `nosniff`, anti-framing and referrer policy on assets and 404 responses. Run the live usability and social/form checks against the current release. If anything fails, restore the exported configuration and stop.

### Task 5: Publish and verify the complete release

**Files:**
- Review all tracked changes from Tasks 1–3.
- Use existing workspace verification scripts: `../verify_live_indexing.py` and `../verify_final_pdfs.py`.

**Interfaces:**
- Consumes: tested local commits and live Cloudflare baseline.
- Produces: a new non-forced `origin/main` commit and verified production deployment.

- [ ] **Step 1: Re-run final local gates**

```bash
git fetch origin main
git merge-base --is-ancestor origin/main HEAD
npm run build
npx playwright test --config=playwright.config.ts
```

Expected: remote history is contained in local history, build succeeds and every test passes. If `origin/main` gained an unexpected commit, stop and reconcile.

- [ ] **Step 2: Publish atomically without force**

Prefer authenticated Git access:

```bash
git push origin HEAD:main
```

If local authenticated Git access is unavailable, use the existing authenticated GitHub browser to stage a one-time guarded archive workflow that verifies the parent, package SHA-256, exact final tree and deletion manifest before committing. Do not delete files through separate web commits and do not force-push.

- [ ] **Step 3: Verify remote and Pages**

```bash
git fetch origin main
git rev-parse origin/main
git rev-parse 'origin/main^{tree}'
git ls-tree -r --name-only origin/main docs | wc -l
```

Expected: remote matches the locally verified release tree, production contains 108 files after removing one War Room file, and the associated Pages run succeeds.

- [ ] **Step 4: Run live functional and privacy verification**

- Require `/warroom/` to return 404.
- Require all 23 sitemap URLs to return 200.
- Run the 22 live usability tests and the 10 targeted social/privacy/form/research tests.
- Verify all three PDFs return 200 with eight pages each.
- Verify homepage, blog, corridor, asset and 404 security headers.
- Verify the new robots policy and purge only the removed War Room URL from Cloudflare cache if it remains cached.
- Use only blocked or mocked form traffic.

- [ ] **Step 5: Report evidence and limitations**

Report the actual commit/tree, release and Pages runs, test counts, private-route result, headers, WAF/settings changes, crawler policy, dependency audit and remaining limitations. Do not claim physical-device coverage, guaranteed scraping prevention, instant indexing or invulnerability.
