# Meridian Credit Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants

1. **Zero Public Read/Write**: Every document under `/databases/{database}/documents` is denied by default via a global catch-all deny rule.
2. **Verified Identity Mandate**: All reads and writes require Firebase Authentication with a verified email (`request.auth.token.email_verified == true`).
3. **Strict PII Isolation**: `/users/{userId}` documents contain analyst email addresses and are accessible (`get`, `create`, `update`) strictly when `request.auth.uid == userId`. Collection-level `list` on `/users` is permanently denied (`allow list: if false`).
4. **Ownership Enforcement on Queries**: Every `allow list` rule on `/alertRules`, `/alertEvents`, `/insightNotes`, and `/watchlist` explicitly checks `resource.data.ownerId == request.auth.uid`, making cross-tenant query scraping mathematically impossible.
5. **Anti-Update-Gap & Strict Schema**: Every `create` and `update` passes through a standalone `isValid[Entity](incoming())` blueprint verifying exact required/allowed keys, string `.size()` bounds, regex ID format (`^[a-zA-Z0-9_\-]+$`), numeric bounds, and enum values.
6. **Temporal & Ownership Immutability**: `ownerId`/`uid` and `createdAt`/`addedAt` are immutable after creation. All `createdAt`, `addedAt`, and `updatedAt` timestamps must strictly equal `request.time`.
7. **Terminal State Locking**: Once an `AlertEvent` reaches `status: "resolved"`, all further updates are rejected.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **P1 — Unauthenticated Read**: Unauthenticated client requests `get` on `/insightNotes/note_1`. Expected: `PERMISSION_DENIED`.
2. **P2 — Unverified Email Spoof**: Authenticated user with `email_verified: false` attempts to create `/alertRules/rule_1`. Expected: `PERMISSION_DENIED`.
3. **P3 — Cross-Tenant PII Scrape**: Authenticated User B attempts `get` on `/users/userA` or `list` on `/users`. Expected: `PERMISSION_DENIED`.
4. **P4 — Identity Spoofing on Create**: Authenticated User A creates `/insightNotes/note_spoof` with `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
5. **P5 — Shadow Field Injection**: User A creates `/alertRules/rule_shadow` with all valid fields plus ghost field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
6. **P6 — ID Poisoning (1.5KB Document ID)**: User A writes `/alertRules/${'a'.repeat(1500)}` or `/alertRules/bad$id!`. Expected: `PERMISSION_DENIED`.
7. **P7 — Denial-of-Wallet Oversized Thesis**: User A creates `/insightNotes/note_big` with `thesis` length `5000` (exceeding `maxLength: 2500`). Expected: `PERMISSION_DENIED`.
8. **P8 — Client-Forged Timestamp**: User A creates `/alertRules/rule_time` with client-supplied `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
9. **P9 — Owner Hijack Update**: User A updates `/insightNotes/note_1` attempting to change `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
10. **P10 — Value Poisoning on Allowed Key**: User A updates `/alertRules/rule_1` modifying only `threshold` and `updatedAt`, but sets `threshold: "invalid_string"`. Expected: `PERMISSION_DENIED`.
11. **P11 — Terminal State Reopen**: User A updates `/alertEvents/evt_resolved` (currently `status: "resolved"`) back to `status: "open"`. Expected: `PERMISSION_DENIED`.
12. **P12 — Unfiltered List Query Scrape**: User A executes `list` on `/insightNotes` without filtering to `where('ownerId', '==', userA)`. Expected: `PERMISSION_DENIED`.
