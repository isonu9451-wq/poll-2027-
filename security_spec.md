# Security Specification & Threat Model — UP 2027 Public Poll

## 1. Data Invariants
1. **Strict PII Isolation**: Public visitors can read only `/polls/{pollId}`, `/polls/{pollId}/candidates/{candidateId}`, and `/polls/{pollId}/tallies/{candidateId}`. None of these documents ever contain mobile numbers, email addresses, or individual voter identifiers.
2. **Admin-Only Individual Vote Access**: `/polls/{pollId}/votes/{voterKey}` stores `voterKey`, `contactType` (`'mobile' | 'email'`), `contactValue`, `mobileNumber`, `emailAddress`, `candidateId`, `candidateName`, `pollId`, `ballotId`, `otpVerified`, `otpProofId`, and server `submittedAt` timestamp. `allow get` and `allow list` strictly require `isAdmin()` (verified email `isonu9451@gmail.com` or `/admins/{uid}`).
3. **One Vote Per Normalized Mobile or Email Per Poll (Atomic)**: Each vote document is keyed by normalized 10-digit Indian mobile (`^[6-9][0-9]{9}$`) or normalized email SHA-256 voter key (`^e_[a-f0-9]{48}$`) inside `/polls/{pollId}/votes/{voterKey}`. `allow update` and `allow delete` are disabled (`false`), and `allow create` verifies `!exists(...)`, `otpVerified == true`, and atomic 3-document `getAfter`/`existsAfter` linkage (`votes` <-> `ballots` <-> `tallies`).
4. **4 UP CM Candidates Only**: Seeded fallback candidates in `isSeededCandidate` allow strictly the 4 CM contenders (`Yogi Adityanath`, `Akhilesh Yadav`, `Mayawati`, `Chandrashekhar Azad`).
5. **Server Timestamp Integrity**: All `submittedAt`, `updatedAt`, and `createdAt` fields must strictly equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated PII Read (`get` / `list` on `/polls/up-2027/votes`)** -> `PERMISSION_DENIED` (`isAdmin()` required).
2. **Email Spoofing (`request.auth.token.email == 'isonu9451@gmail.com'` with `email_verified == false`)** -> `PERMISSION_DENIED`.
3. **Duplicate Voter Key (`create` `/polls/up-2027/votes/9876543210` or `/votes/e_<hash>` when already exists, or `update`)** -> `PERMISSION_DENIED`.
4. **Invalid Voter Key / Mobile Format (`voterKey: "12345"` or `"user@example.com"` unhashed path)** -> `PERMISSION_DENIED`.
5. **Voter Key / Contact Mismatch (`votes/9876543210` with `contactValue: "9876543211"` or `contactType: "email"`)** -> `PERMISSION_DENIED`.
6. **Ghost Field / Shadow Field Injection (`votes/9876543210` with extra `isAdmin: true`)** -> `PERMISSION_DENIED` (`hasOnly` check).
7. **Unverified Vote Flag (`otpVerified: false`)** -> `PERMISSION_DENIED`.
8. **Tally Inflation Without Vote (`update` `/tallies/1` with `votes: 9999` or without `ballots/{ballotId}`)** -> `PERMISSION_DENIED`.
9. **Tally Multi-Increment (`update` `/tallies/1` with `votes: existing.votes + 2`)** -> `PERMISSION_DENIED`.
10. **Spoofed Client Timestamp (`submittedAt: "2020-01-01T00:00:00Z"` instead of `request.time`)** -> `PERMISSION_DENIED`.
11. **Closed Poll / Removed Non-CM Candidate (`candidateId: "999"` or deactivated candidate)** -> `PERMISSION_DENIED`.
12. **Ballot Lock Replay (`reusing existing ballotId` in `tallies` or `ballots`)** -> `PERMISSION_DENIED` (`!exists(.../ballots/...)`).
