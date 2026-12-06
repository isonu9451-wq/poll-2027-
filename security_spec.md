# Security Specification & Threat Model — UP 2027 Public Poll

## 1. Data Invariants
1. **Strict PII Isolation**: Public visitors can read only `/polls/{pollId}`, `/polls/{pollId}/candidates/{candidateId}`, and `/polls/{pollId}/tallies/{candidateId}`. None of these documents ever contain a phone number or individual voter identifier.
2. **Admin-Only Individual Vote Access**: `/polls/{pollId}/votes/{mobileNumber}` stores the normalized 10-digit Indian mobile number, `candidateId`, `candidateName`, `pollId`, `ballotId`, and server `submittedAt` timestamp. `allow get` and `allow list` strictly require `isAdmin()` (verified email `isonu9451@gmail.com` or `/admins/{uid}`).
3. **One Vote Per Normalized Mobile Number Per Poll (Atomic)**: Each vote document is keyed by normalized 10-digit Indian mobile number (`^[6-9][0-9]{9}$`) inside `/polls/{pollId}/votes/{mobileNumber}`. `allow update` is disabled (`false`), and `allow create` verifies `!exists(...)` alongside atomic 3-document `getAfter`/`existsAfter` linkage (`votes` <-> `ballots` <-> `tallies`).
4. **No Arbitrary Tally Tampering**: `/polls/{pollId}/tallies/{candidateId}` can only be created with `votes == 1` or updated with `votes == existing().votes + 1` when bound atomically to a brand-new `ballots/{ballotId}` and `votes/{mobileNumber}` document created in the same transaction.
5. **Server Timestamp Integrity**: All `submittedAt`, `updatedAt`, and `createdAt` fields must strictly equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated PII Read (`get` / `list` on `/polls/up-2027/votes`)** -> `PERMISSION_DENIED` (`isAdmin()` required).
2. **Email Spoofing (`request.auth.token.email == 'isonu9451@gmail.com'` with `email_verified == false`)** -> `PERMISSION_DENIED`.
3. **Duplicate Mobile Vote (`create` `/polls/up-2027/votes/9876543210` when already exists, or `update`)** -> `PERMISSION_DENIED`.
4. **Invalid Mobile Format (`mobileNumber: "12345"` or `"+919876543210"` unnormalized)** -> `PERMISSION_DENIED` (`^[6-9][0-9]{9}$`).
5. **Mobile / Document ID Mismatch (`votes/9876543210` with `mobileNumber: "9876543211"`)** -> `PERMISSION_DENIED`.
6. **Ghost Field / Shadow Field Injection (`votes/9876543210` with extra `isAdmin: true` or `verified: true`)** -> `PERMISSION_DENIED` (`hasOnly` check).
7. **Tally Inflation Without Vote (`update` `/tallies/1` with `votes: 9999` or without `ballots/{ballotId}`)** -> `PERMISSION_DENIED`.
8. **Tally Multi-Increment (`update` `/tallies/1` with `votes: existing.votes + 2`)** -> `PERMISSION_DENIED`.
9. **Spoofed Client Timestamp (`submittedAt: "2020-01-01T00:00:00Z"` instead of `request.time`)** -> `PERMISSION_DENIED`.
10. **Closed Poll Vote Injection (`create` vote when `/polls/up-2027.isOpen == false`)** -> `PERMISSION_DENIED`.
11. **Inactive / Unknown Candidate Vote (`candidateId: "999"` or deactivated candidate)** -> `PERMISSION_DENIED`.
12. **Ballot Lock Replay (`reusing existing ballotId` in `tallies` or `ballots`)** -> `PERMISSION_DENIED` (`!exists(.../ballots/...)`).
