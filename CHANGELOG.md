# Changelog

All notable changes to this project are documented in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project versions
follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.7.0] - 2026-12-18

### Added

- The admin shell is rebuilt on shadcn/ui with permission-aware navigation,
  route boundaries and shared design tokens; every domain screen (dashboard,
  system, product, inventory, order, warehouse, logistics, supplier, purchase,
  finance, document, tenant, approval/audit/ops, platform-agent workbench,
  profile/settings, e-commerce administration, analytics workbench and
  notification centre) is ported to the new primitives.
- Shop storefront and live-room UI are ported to the new shell, and the
  direct order-payment call is removed.
- Theme system follows the OS preference; a toast wrapper replaces the Ant
  Design message API.
- Vercel deployment support: `vercel.json`, the production gateway mapping for
  all 25 `API_*_TARGET` variables in `.env.example` and
  `docs/VERCEL_DEPLOYMENT.md`.

### Changed

- Ant Design runtime dependencies are removed; the UI layer is Tailwind CSS v4
  plus shadcn/ui.
- Upgraded Next.js 16.5.1, Tailwind CSS 4.3.5, TanStack Query 5.108.4,
  Zustand 5.1.0, mermaid 12.3.0, `@xyflow/react` 13.0.3,
  `@hookform/resolvers` 7.0.9, Vitest 5.1.2, jsdom 31.0.1 and
  `eslint-config-next` 16.4.6.
- Transitive lockfile security refresh: vite 8.4.4, cross-spawn 7.1.2,
  websocket-driver 0.8.3, dompurify 3.5.1, basic-ftp, glob and minimatch.
- Vitest `testTimeout` raised to 20s for stable jsdom cold starts in CI.

### Verified

- TypeScript typecheck, ESLint (0 errors) and production build passed.
- 471 unit tests passed across 74 files.

## [0.6.0] - 2026-11-30

### Added

- Personal center completes avatar upload, browser timezone propagation,
  two-factor setup, session security, notification channel preferences and
  quiet-hours controls.
- User administration gains detail, batch actions, CSV import/export, login and
  session history, department selection and date-time editing.
- Inventory adds a batch expiry dashboard with catalog mapping, batch queries and
  reservation updates.
- Agent workbench unifies enterprise and browser tasks, approvals, assistance
  insights and the operations console; product forms gain AI-assisted writing.
- Navigation becomes permission-aware and responsive, with dedicated Agent and
  operations entries and complete Chinese/English labels.

### Changed

- Deployment scripts validate runtime targets, and the Agent BFF proxy preserves
  its versioned API path.
- Business screens use product-facing copy instead of backend-gap or internal
  terminology.

### Verified

- TypeScript typecheck, ESLint and production build passed.
- 437 unit tests passed across 70 files.

## [0.5.0] - 2026-11-14

Covers everything merged after `v0.4.0` (`3e563d3`) — 2 non-merge commits.

### Added

- Smart replenishment screen: `/[locale]/inventory/replenishment` with a
  suggestion list (generate, convert) and a detail panel for human review —
  per-row quantity editing, adopt, reject with a mandatory reason, and the
  frozen decision snapshot behind every suggested quantity (`#45`, `#46`).
  The state machine (`editable` / `decidable` / `convertible`) is derived once
  in the mapper so the UI cannot offer an action the backend rejects.
- Inventory module gains 14 `inventory:replenishment:*` permission codes,
  mirroring `033_replenishment_permissions.sql` one-to-one.
- 24 mapper tests pinning the transition matrix and the flag parser; the parser
  ignores unknown flags so a newer backend cannot break an older screen.

### Notes

The UI is wired to `platform-inventory`'s
`/api/v1/inventory/replenishment/**`, which ships in
`cognora-aura-platform`. This release is the frontend half only — the endpoints
must be deployed, and the permission codes seeded (`033` runs from
`scripts/db/seed/seed-all.*`), before the screen returns data.

## [0.4.0] - 2026-11-06

Covers everything merged after `v0.3.0` (`33b9f80`) — 10 non-merge commits. The
`v0.4.0` tag is not created yet — tagging is the release step and is done
separately.

### Added

- Settings self-service is wired to real APIs: typed contracts/services for
  `GET`/`POST /api/auth/sessions`, `PUT /api/system/users/me` and
  `GET`/`PUT /api/system/config`. The security, profile and preferences pages
  fall back to an unavailable state when the backend endpoints are not
  deployed yet (`#23`).
- Inventory and logistics action flows: a reservation board (lookup, confirm
  and release with disabled-reason tooltips), a stock-movement screen and
  before/after previews on the adjust/transfer forms; a waybill detail screen
  with guarded status transitions, a tracking timeline, a freight quote
  breakdown and a reconciliation list. The logistics status enum now matches
  the backend `WaybillStatus` 0-6 (`#24`).
- Finance, brand, audit and tenant module pages completed (`#28`).

### Changed

- CodeQL moved from a checked-in workflow to GitHub's default setup; the
  duplicate `codeql.yml` removed (`9522b48`), and the dev-only minimatch ReDoS
  risk documented (`7a6a12c`, `0e9a745`).
- The READMEs and changelog were aligned with the 0.3.0 state, including the
  `/settings` and `/profile` routes and the settings feature (`#31`).

### Fixed

- Half-mapped audit verbs (`修改` and the remaining Chinese labels) now map to
  their English equivalents instead of falling through (`edbe755`, `#32`).

### Build & CI

- Docker actions pinned to commit SHAs and run on the node24 runtime
  (`36018d7`, `#29`).

## [0.3.0] — 2026-11-05

### Added

- Personal center: `/settings/profile`, `/settings/security` and `/settings/notifications`.
  Profile data comes from `GET /api/auth/userinfo`; account security reuses
  `POST /api/system/users/change-password` and the WebAuthn credential endpoints;
  notification preferences use `sys-user-notification-preference` (`#18`).
- System settings: `/settings/preferences`, split into platform and tenant scope.
  Dictionary summary links to the existing dictionary screen, tenant base settings
  use `tenant:tenant:view` / `tenant:tenant:update`, and tenant-config rows use
  `tenant:config:page` / `create` / `update` (`#19`).

### Documented

- The four backend endpoints still missing for these screens are recorded in
  [docs/BACKEND_GAPS.md](docs/BACKEND_GAPS.md): login sessions, self-scoped
  logout-others, platform `system/config`, and a non-admin self-profile update
  (`#20`).

### Changed

- Removed the concrete private LAN address from the proxy comments and the
  origin/request-id tests. The origin fixtures now use `127.0.0.1`, and the
  request-id test comment no longer carries the broken UTF-8 dash (`#21`).

## [0.2.0] - 2026-11-04

### Added

- First public release of the standalone frontend: the gateway-backed business
  screens, the Next.js proxy chain driven by `API_*_TARGET`, and the standalone
  (`next build` output) plus Docker/tar deployment artefacts.
- Annotated tag `v0.2.0` and GitHub Release
  `v0.2.0 — first public release`, published with the deploy bundle and the
  `ghcr.io/dengxingzhi000/cognora-aura-web:0.2.0` image.
