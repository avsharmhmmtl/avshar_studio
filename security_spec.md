# Portfolio Security Specification

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped verified admin (`mhmmtlavsr344@gmail.com` with `email_verified == true`) or UIDs present in `/admins/{uid}` may create, update, or delete portfolio content (`/portfolio`, `/projects`, `/services`, `/experiences`) or read/manage `/messages`.
2. **Draft Isolation**: Unauthenticated visitors can only read and list `/projects`, `/services`, and `/experiences` where `published == true`. Drafts (`published == false`) are strictly restricted to admins.
3. **PII Isolation**: Visitor contact messages (`/messages/{messageId}`) contain visitor PII (`senderEmail`, `senderName`, `message`). Visitors can only `create` new messages with `isRead == false` and server-verified `createdAt == request.time`. Only admins can `get`, `list`, `update` (`isRead` only), or `delete` messages.
4. **Schema & Volumetric Integrity**: All document IDs are checked against `^[a-zA-Z0-9_-]+$` (`<= 128` chars). Every string field has explicit min/max size bounds, and arrays (`metrics`, `deliverables`) have strict size caps.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation, `createdAt` is immutable on update, and `updatedAt` must equal `request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Project Creation**: Unauthenticated `POST /projects/hacked` -> `PERMISSION_DENIED`.
2. **Non-Admin Verified User Update**: Signed-in non-admin user tries `update /portfolio/main` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Token with `email == mhmmtlavsr344@gmail.com` and `email_verified == false` tries to write `/projects/p1` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Project**: Admin sends extra `isVerified: true` field on `create /projects/p1` -> `PERMISSION_DENIED` (`hasOnly` rejects).
5. **ID Poisoning**: Creating `/projects/bad$id..with..chars` or >128 char ID -> `PERMISSION_DENIED`.
6. **Draft Scraping by Visitor**: Unauthenticated `list /projects` without `where('published', '==', true)` -> `PERMISSION_DENIED`.
7. **PII Leak Attempt**: Unauthenticated or non-admin user attempts `get /messages/m1` or `list /messages` -> `PERMISSION_DENIED`.
8. **Pre-Marked Read Message**: Visitor submits `/messages/m2` with `isRead: true` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Creating `/messages/m3` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
10. **Immutable Message Tampering**: Admin attempts to alter `senderEmail` or `message` body while updating `/messages/m1` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(['isRead'])` + equality checks).
11. **Denial-of-Wallet Oversized String**: Submitting a 500KB `summary` or `message` -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Non-admin attempts `create /admins/{uid}` -> `PERMISSION_DENIED`.
