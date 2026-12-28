# Security Specification — SMK TARBIYATUL ISLAM NWDI WANASABA

## 1. Data Invariants
- Every document write requires an authenticated, email-verified Firebase Auth user (`request.auth != null && request.auth.token.email_verified == true`).
- Administrator privileges belong strictly to the bootstrapped verified admin email (`abck3907@gmail.com`) or UIDs present in `/admins/{uid}`. Users cannot self-assign `role: "admin"` or modify `admins/{uid}`.
- PII documents inside `/users/{userId}` are readable and writable only by the matching owner (`userId == request.auth.uid`) or a verified admin.
- Workspace operational records (`/school_workspaces/{workspaceId}/records/{recordId}`) must belong to the authenticated user's own workspace (`workspaceId == request.auth.uid`) or be accessed by a verified admin, with `ownerId == request.auth.uid` enforced on create and immutable on update.
- All document IDs match `^[a-zA-Z0-9_\-]+$` and are `<= 128` characters.
- All timestamps (`createdAt`, `updatedAt`) match `request.time`.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1`.
2. Unverified email spoof trying to act as `abck3907@gmail.com` with `email_verified: false`.
3. Self-escalation: user creating `/users/{ownUid}` with `role: "admin"`.
4. Shadow field injection: creating `/users/{ownUid}` with extra key `"isSuperAdmin": true`.
5. Cross-user PII read: user A reading `/users/userB`.
6. Cross-user workspace list scraping: user A listing `/school_workspaces/userB/records`.
7. ID poisoning: creating a record with a 500-char document ID or invalid characters `../evil`.
8. Owner spoofing: creating a record with `ownerId: "someoneElse"`.
9. Timestamp spoofing: creating a record with client-side fake `createdAt` not equal to `request.time`.
10. Immortal field tampering: updating `createdAt` or `ownerId` on an existing record.
11. Unbounded string/payload injection: `message` with > 2000 characters in `/chats`.
12. Creating `/admins/{ownUid}` as a non-admin user.
