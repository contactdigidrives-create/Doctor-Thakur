# Clinic Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: Patient phone numbers, email addresses, ages, medication lists, and messages are NEVER readable (`get` or `list`) publicly or by non-admin users. Only verified clinic admins (`isAdmin()`) can read, list, update, or delete records.
2. **Public Submission Integrity**: Public visitors may only `create` documents in `/appointments/{appointmentId}` (`status == 'pending'`) and `/messages/{messageId}` (`status == 'unread'`). Document IDs must match `^[a-zA-Z0-9_\-]+$` (<= 64 chars) and equal the `id` field.
3. **Temporal & Immutable Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on updates. `updatedAt` must equal `request.time` on updates.
4. **Strict Key Allowlists**: Every write checks `keys().hasAll(...) && keys().hasOnly(...)` and every update restricts changed keys via `affectedKeys().hasOnly(...)`.
5. **Verified Admin Accounts**: Admin checks require `request.auth.token.email_verified == true` or explicit membership in `/admins/{uid}`.
