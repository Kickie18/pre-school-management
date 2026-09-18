# Preschool Admin UI

Enterprise Angular admin portal for the Preschool Management API (`docs/API-WORKFLOW.md`). Built with standalone
components, Signals, OnPush change detection, and SSR.

## Glass Design System

The app uses a dark-first **glassmorphism** theme (frosted/translucent surfaces, blur, soft glow) built entirely
with CSS custom properties + a few Sass mixins — no extra runtime dependency.

- **Tokens** (`src/styles/abstracts/_tokens.scss`): `--color-primary` (#4F46E5), `--color-secondary` (#7C3AED),
  `--color-accent` (#06B6D4), `--color-success/warning/danger`, `--glass-bg`, `--glass-border`, `--glass-shadow`,
  `--glass-blur`, `--glass-radius`, `--background-color`, `--surface-color`, `--text-color`, motion durations/easing.
  Light theme overrides the same variables under `body.theme-light`.
- **Mixins** (`src/styles/abstracts/_mixins.scss`): `glass-surface($radius, $blur)` (background + border + blur +
  shadow, with a `@supports` fallback to a solid surface where `backdrop-filter` isn't supported),
  `glass-hover` (lift + glow on hover/focus, disabled under `prefers-reduced-motion`), `glass-gradient-border`,
  `reduced-motion`.
- **Global retrofit** (`src/styles/global.scss`): re-skins existing Angular Material primitives app-wide —
  toolbar, sidenav, cards, tables (sticky header + row hover), dialogs/menus, paginator, raised buttons — so
  every feature screen picks up the theme without per-component edits. Also defines the animated gradient
  background (`body::before`, a single composited layer — not nested blurred containers), `.glass-panel`,
  `.glass-card`, `.glass-btn` utility classes, and `.anim-fade-in` / `.anim-slide-up` animation classes.
- **Reusable primitives** (`src/app/shared/components/glass-*`): `GlassCardComponent`, `GlassButtonComponent`,
  `GlassInputComponent` (a `ControlValueAccessor` with a floating label), `GlassModalComponent` (for
  `MatDialog.open(...)`), `GlassNavbarComponent` (sticky, content-projected nav bar) — standalone, `OnPush`,
  signal-based inputs/outputs, for use outside the Material-retrofitted areas (e.g. marketing/landing sections).
- **Theme switching**: `ThemeService` (`core/services/theme.service.ts`) defaults to **dark** on first visit,
  persists the user's explicit choice in `localStorage`, and toggles `body.theme-dark`/`body.theme-light`.

### Best practices / gotchas

- Never nest glass surfaces (a `.glass-card` inside a `.glass-panel`) — stacked `backdrop-filter`s compound the
  paint cost and look muddy. Pick one glass layer per region.
- Angular Material theme mixins must be included **once**: typography + density are shared
  (`mat.all-component-typographies`/`all-component-densities`, included once in `global.scss`), and only
  `mat.all-component-colors($theme)` is re-run per `body.theme-*` class. Calling `all-component-themes` per
  theme duplicates typography/density CSS (Angular Material will warn, and the bundle grows).
- Any custom override of a Material selector (e.g. `.mat-mdc-card`) must be nested under the same
  `body.theme-dark, body.theme-light` selector Material's own mixins use — otherwise the generated Material
  rule wins on specificity even if your rule comes later in the file.
- All hover/lift/glow transitions and the background gradient animation are disabled under
  `prefers-reduced-motion: reduce` (see `reduced-motion` mixin usage in `global.scss`).
- `backdrop-filter` gracefully degrades to a solid `--surface-color-strong` background via `@supports not
  ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` for older/low-end browsers.

## Stack

- Angular 18 (standalone, signals, `@defer`, SSR via `@angular/ssr` + Express)
- Angular Material 18 (M2 theming, light/dark mode)
- RxJS (only for async streams: HTTP, debounced search, token refresh race handling)
- Karma + Jasmine for unit tests

## Getting Started

> npm install requires network access to a valid npm registry. If you see `E401`/`E403` errors, fix your
> registry credentials (`npm login` / Artifactory token) or point `.npmrc` at a reachable registry first.

```bash
npm install
npm start                 # dev server at http://localhost:4200, proxies nothing by default
npm run build:prod        # production browser + server bundles in dist/preschool-admin-ui
npm run serve:ssr         # run the compiled Express SSR server
npm test                  # Karma/Jasmine unit tests (watch mode)
npm run test:ci           # headless, single run, with coverage
```

Configure the API URL in `src/environments/environment*.ts` (`apiBaseUrl`). It defaults to
`http://localhost:5175/api` in development, matching the .NET API's default Kestrel port.

## Folder Structure

```text
src/app/
  core/         Singletons: services, guards, interceptors, models, enums, constants, tokens, config, utilities
  shared/       Reusable, presentation-only: components, directives, pipes, layouts, validators, types
  state/        Signal stores (state/signals), the store factory (state/store), and facades (state/facades)
  features/     Lazy-loaded, routed feature modules (auth, dashboard, schools, teachers, parents, classrooms,
                students, settings) — one folder per domain entity from the API
  routes/       Root route table (app.routes.ts)
```

### Why facades over raw services in components

Components inject a `*Facade` (e.g. `StudentsFacade`), never the API service or signal store directly. The facade
composes the CRUD API service + signal store + notifications, giving components a single, testable dependency and
keeping HTTP/state wiring out of templates (SOLID: dependency inversion + single responsibility).

## Coding Standards

1. **Standalone only.** No NgModules. Every component/directive/pipe sets `standalone: true` and declares its own
   `imports`.
2. **OnPush everywhere.** `changeDetection: ChangeDetectionStrategy.OnPush` on every component. Mutate state only
   through signals (`.set`/`.update`) or immutable object spreads — never mutate arrays/objects in place.
3. **Signals for state, RxJS for streams.** Use `signal`/`computed` for component and feature state. Reach for RxJS
   only when you need operators over time (HTTP requests, debounced input, token-refresh race conditions).
4. **Strict TypeScript.** `strict: true` plus `noImplicitOverride`, `noPropertyAccessFromIndexSignature`,
   `strictTemplates`. No `any`; prefer `unknown` and narrow.
5. **One responsibility per file.** Services extend `BaseApiService`/`CrudService` instead of duplicating HTTP
   plumbing. Guards are factory functions (`roleGuard([...])`) so they stay declarative in the route table.
6. **Naming.** `*.component.ts`, `*.service.ts`, `*.guard.ts`, `*.interceptor.ts`, `*.directive.ts`, `*.model.ts`,
   `*.routes.ts`. Signals expose readonly views (`.asReadonly()`/`computed`) from stores; never expose the raw
   `WritableSignal`.
7. **Accessibility.** All interactive icons have `aria-label`; dialogs use `MatDialog` (focus-trapped); toasts use
   `aria-live="polite"`; skip-to-content friendly landmark (`#main-content`) in the shell layout.
8. **No business logic in templates.** Templates call component methods/computed signals; complex branching lives
   in the component class or a pipe/util function.
9. **Testing.** Every guard/interceptor/service gets a `.spec.ts`. Mock dependencies with `jasmine.createSpyObj`;
   never hit the real network — use `provideHttpClientTesting()`.
10. **Commits/PRs.** Keep features behind their own lazy-loaded route chunk; do not import feature code from
    `core`/`shared`.

## Security Notes

- JWT is stored in `localStorage` behind a lightweight XOR-obfuscation (`secure-storage.util.ts`). This deters
  casual inspection but is **not** a substitute for httpOnly, `SameSite=Strict` cookies — migrate to a
  cookie-based session if XSS risk in your deployment is high.
- `authInterceptor` strips tokens from `Auth/login` and `Auth/refresh` requests and transparently retries the
  original request once after a refresh, single-flighting concurrent refreshes via a `BehaviorSubject` gate.
- `nginx.conf` sets `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and
  `Permissions-Policy`. Tighten `connect-src`/`script-src` for your real CDN/API origins before going live.
- Route guards (`authGuard`, `roleGuard`) run on the client; the API must independently enforce authorization
  (it already does per `docs/API-WORKFLOW.md` — client guards are UX only, not a security boundary).

## Production Optimization Checklist

- [ ] Run `npm run build:prod` and confirm the `anyComponentStyle`/`initial` budgets in `angular.json` are not
      exceeded (fail the CI build otherwise).
- [ ] Verify `@defer` blocks (see `dashboard.component.html`) are used for any heavy, below-the-fold content.
- [ ] Confirm all lists use `trackBy`/`track` expressions (data table uses `trackRow`; loops use `track`).
- [ ] Enable `provideClientHydration(withEventReplay())` (already configured) and test SSR output has no
      hydration mismatches (`ng build && npm run serve:ssr`, check server logs for hydration warnings).
- [ ] Serve static assets with long-lived, immutable cache headers (see `nginx.conf`) and hashed filenames
      (`outputHashing: all` is set for the production configuration).
- [ ] Audit bundle size: `npm run analyze` (requires `webpack-bundle-analyzer` devDependency) after adding new
      third-party packages.
- [ ] Lighthouse pass ≥ 90 for Performance/Accessibility/Best Practices/SEO on `/dashboard` and `/auth/login`.
- [ ] Confirm environment files never contain secrets — only public API base URLs.
- [ ] Rotate/verify JWT expiry (`tokenRefreshSkewSeconds`) matches the API's access-token lifetime.
- [ ] Run `npm audit --production` and address high/critical vulnerabilities before release.

## Docker

```bash
# Static SPA (Nginx) — recommended default
docker build -t preschool-admin-ui .
docker run -p 8080:80 preschool-admin-ui

# SSR (Node/Express) variant
docker build -f Dockerfile.ssr -t preschool-admin-ui-ssr .
docker run -p 4000:4000 preschool-admin-ui-ssr
```

`nginx.conf` proxies `/api/` to a `preschool-api` upstream — update the `proxy_pass` host to match your API
container/service name, or remove it if the SPA calls an absolute API URL instead.

## CI/CD

`.github/workflows/ci-cd.yml` lints, runs headless unit tests with coverage, builds the production bundle, and
(on `main`) builds the Docker image. Extend the `docker-build` job with a registry push + deploy step for your
target environment.
