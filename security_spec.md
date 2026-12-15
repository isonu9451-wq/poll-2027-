# Janmat UP 2027 — Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: All paths not explicitly matched deny read and write (`/{document=**}`).
2. **One Google-Verified Vote Per Account (`/votes/{uid}`)**:
   - Only a verified Google Sign-In user (`sign_in_provider == 'google.com'`, `email_verified == true`) may `create` `/votes/{request.auth.uid}` or `get` their own vote (`/votes/{request.auth.uid}` or legacy `/votes/{googleSub}`).
   - `list`, `update`, and `delete` on `/votes` are strictly denied for regular users (`list` allowed only for verified admins).
   - Duplicate votes are blocked if EITHER `/votes/{request.auth.uid}` OR legacy `/votes/{googleSub}` already exists.
   - Every `/votes/{request.auth.uid}` create MUST atomically bind to both `/candidates/{candidateId}` and `/districtStats/{districtSlug}` in the same Firestore transaction (`getAfter` matching `lastVoteId == request.auth.uid`).
3. **Public Aggregates Without Inflation (`/candidates/{candidateId}` and `/districtStats/{districtSlug}`)**:
   - Public `get`/`list` allowed (contains zero PII).
   - Clients can ONLY create (with `verifiedVotes == 1`) or increment (`+ 1`) when a brand-new `/votes/{request.auth.uid}` is atomically created in the same transaction (`!exists` before for both `uid` and `googleSub`, `existsAfter` matching `candidateId` & `districtSlug`).
   - Direct deletes are forbidden; arbitrary multi-vote jumps or decreases are blocked.
4. **Strict Field Validation & Server Timestamps**:
   - `age` must be an integer `18..99`.
   - `candidateId` must belong to the 6 allowlisted candidates (`akhilesh`, `yogi`, `mayawati`, `azad`, `aradhana`, `owaisi`).
   - `region` must belong to the 6 UP regions (`Paschim UP`, `Rohilkhand`, `Braj`, `Awadh`, `Bundelkhand`, `Purvanchal`).
   - `createdAt` and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Payloads (All Must Fail Validation / Rules)
1. Unauthenticated create to `/votes/uid_example` -> `PERMISSION_DENIED`.
2. Signed-in user attempting to `get` or `create` `/votes/{otherUid}` or `/votes/{otherGoogleSub}` -> `PERMISSION_DENIED`.
3. Signed-in user attempting `list` on `/votes` -> `PERMISSION_DENIED`.
4. Duplicate vote create when `/votes/{uid}` or legacy `/votes/{googleSub}` already exists -> `PERMISSION_DENIED`.
5. Update or delete attempt on `/votes/{voteId}` -> `PERMISSION_DENIED`.
6. Underage vote (`age: 17`) or invalid age (`age: 120`) -> rejected.
7. Invalid candidate ID (`candidateId: "unknown"`) -> rejected.
8. Invalid UP region (`region: "Maharashtra"`) -> rejected.
9. Shadow field (`isAdmin: true` or `extra: 1`) in `/votes`, `/candidates`, or `/districtStats` -> rejected by `hasOnly()`.
10. Standalone increment to `/candidates/akhilesh` (`verifiedVotes + 10`) without matching atomic `/votes/{googleSub}` creation -> `PERMISSION_DENIED`.
11. Standalone increment or cross-candidate manipulation in `/districtStats/{districtSlug}` -> `PERMISSION_DENIED`.
12. Client-forged timestamp (`createdAt: "2026-01-01T00:00:00Z"` instead of `request.time`) -> `PERMISSION_DENIED`.
