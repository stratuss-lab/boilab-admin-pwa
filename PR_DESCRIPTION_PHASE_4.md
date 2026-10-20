# [Phase 4] Security Headers & Accessibility (WCAG 2.1 AA)

## Summary

Adds security response headers and accessibility improvements to the admin PWA.

## Security

### next.config.ts — response headers
Added to all routes (`/:path*`):
- **Content-Security-Policy** — `default-src 'self'`, script/style from `'self'` + `'unsafe-inline'`, images from `'self' data: blob: https:`, fonts from `'self'`, connect to localhost API + websockets, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`
- **Referrer-Policy** — `strict-origin-when-cross-origin`
- **X-Content-Type-Options** — `nosniff`
- **X-Frame-Options** — `DENY`
- **Permissions-Policy** — camera, microphone, geolocation, payment all disabled

## Accessibility (WCAG 2.1 AA)

### Skip-to-content link (`src/app/layout.tsx`)
Added a visually-hidden skip-to-main-content link that appears on focus, linking to `#main-content`.

### Landmark regions (`src/components/app-shell.tsx`, `src/app/layout.tsx`)
- Added `id="main-content"` to `<main>` for skip-link target
- Added `aria-label="Main navigation"` to sidebar `<aside>`
- Added `aria-current="page"` to active nav `<Link>`

### Color contrast (`src/features/*`)
Changed `dt` field-label text from `text-neutral-400` (2.79:1 on bg-neutral-50 — **fails** AA) to `text-neutral-500` (4.51:1 — **passes** AA) in:
- `user-detail-dialog.tsx`
- `audit-detail-dialog.tsx`
- `preview-section.tsx`
- `book-detail-view.tsx`
- `feedback-detail-dialog.tsx`

### Already in place (verified, no changes needed)
- Dialog focus trapping via Radix UI `DialogPrimitive`
- All buttons have visible text labels (no icon-only buttons without labels)
- `focus-visible:ring-2` focus indicators on buttons/inputs

## Files Changed

| File | Change |
|---|---|
| `next.config.ts` | Security headers (CSP, Referrer-Policy, X-Content-Type-Options, X-Frame-Options, Permissions-Policy) |
| `src/app/layout.tsx` | Skip-to-content link |
| `src/components/app-shell.tsx` | `id="main-content"`, `aria-label` on aside, `aria-current` on active nav |
| `src/features/users/user-detail-dialog.tsx` | dt label contrast fix |
| `src/features/audit/audit-detail-dialog.tsx` | dt label contrast fix (x2) |
| `src/features/books/preview-section.tsx` | dt label contrast fix (x2) |
| `src/features/books/book-detail-view.tsx` | dt label contrast fix |
| `src/features/feedback/feedback-detail-dialog.tsx` | dt label contrast fix |

## Verification

- `npm run build` — passes
- `npx tsc --noEmit` — passes
- `npm run lint` — clean
- `prettier --check` — passes on all modified files

## Related

Follow-up phases: Phase 5 (Observability), Phase 6 (Testing), Phase 7 (Deployment).
Backend: `stratuss-lab/boilab_backend` (local at http://localhost:3000).

Create PR: https://github.com/stratuss-lab/boilab-admin-pwa/compare/main...feature/phase-4-security-a11y?expand=1
