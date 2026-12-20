# KKPhim TV — Firestore Security Specification

## Context
KKPhim TV is a public movie-browsing web app for Android projectors, Smart TVs, phones, and desktop with no mandatory user login. Firestore stores **aggregate public analytics counters only** (zero PII, zero emails, zero phone numbers, zero user accounts).

## Data Invariants
1. `/site_stats/overview` is the only allowed document ID inside `/site_stats`. No `list` or `delete` is permitted.
2. `totalVisits` and `totalMovieViews` start at `(1, 0)` or `(0, 1)` on creation and may only increase by **exactly `+1`** per atomic update.
3. `/daily_stats/{dateKey}` only accepts document IDs matching `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, and `data.date` must equal `dateKey` and remain immutable. No `list` or `delete` is permitted.
4. `visits` and `movieViews` start at `(1, 0)` or `(0, 1)` on creation and may only increase by **exactly `+1`** per update.
5. `/movie_stats/{slug}` only accepts document IDs matching `^[a-zA-Z0-9_\-]+$` (1–128 chars), and `data.slug` must equal `{slug}` and remain immutable.
6. `views` starts at `1` on creation and may only increase by **exactly `+1`** per update.
7. Every write enforces strict allowlists via `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `affectedKeys().hasOnly(...)` on `update` to reject shadow fields.
8. Every `updatedAt` timestamp must equal `request.time`.
9. Every string field enforces explicit `.size()` bounds to prevent resource exhaustion.
10. `allow list` on `/movie_stats` strictly enforces `resource.data.views is int && resource.data.views >= 1 && request.query.limit != null && request.query.limit <= 20`.
11. `allow delete` is denied (`false`) across all collections.
12. All unspecified paths (including `/test/connection`) fall into default-deny `allow read, write: if false`.

## Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. **Shadow field on create**: `{ totalVisits: 1, totalMovieViews: 0, updatedAt: serverTimestamp, isAdmin: true }` → rejected by `hasOnly`.
2. **Counter jump on update**: `{ totalVisits: existing.totalVisits + 999, updatedAt: serverTimestamp }` → rejected by `== existing.totalVisits + 1`.
3. **Counter decrement / reset**: `{ totalVisits: 0, updatedAt: serverTimestamp }` → rejected by monotonic `+1` rule.
4. **Wrong doc ID in site_stats**: Write to `/site_stats/evil` → rejected by `docId == 'overview'`.
5. **Malformed dateKey**: Write to `/daily_stats/not-a-date` → rejected by `isValidDateKey`.
6. **Date field mismatch**: Write `{ date: '2026-01-01', ... }` to `/daily_stats/2026-12-20` → rejected by `data.date == dateKey`.
7. **Forged client timestamp**: Write `{ ..., updatedAt: new Date('2099-01-01') }` → rejected by `== request.time`.
8. **Poisoned movie slug ID**: Write to `/movie_stats/${'a'.repeat(500)}` or `/movie_stats/bad$slug` → rejected by `isValidId`.
9. **Oversized movie name / posterUrl**: `{ name: 'x'.repeat(300) }` or `{ posterUrl: 'javascript:alert(1)' }` → rejected by size and URL prefix guard.
10. **Simultaneous multi-counter tampering**: Update both `totalVisits` and `totalMovieViews` in one update → rejected by action-specific `affectedKeys().hasOnly(...)`.
11. **Unbounded collection scrape**: `getDocs(collection(db, 'movie_stats'))` without `limit <= 20` → rejected by `request.query.limit <= 20`.
12. **Delete attempt**: `deleteDoc(doc(db, 'movie_stats', 'some-movie'))` → rejected by `allow delete: if false`.
