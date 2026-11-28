# Design & Presentation Pass Notes — Lexis Pro Kenya

These notes record items inspected during the design pass that remain **unchanged** because they fall outside the presentation-only scope (requiring `src/api/*`, `src/content/claims.ts`, `src/contexts/*`, or feature-flag decisions).

## 1. Untouched Claim & Legal Copy (`src/content/claims.ts`)

Per Section 5, `src/content/claims.ts` was left completely untouched. The following exported strings are rendered verbatim in the UI and remain under separate legal/product review:

- `PRIVILEGED_SEAL_LABEL`: `"Privileged · Firm only"` — rendered in `src/components/Seal.tsx` (`PrivilegedSealMark`) and `PageHeader`.
- `DOCUMENTS_ADVOCATES_ACT_NOTICE`: `"Encrypted at rest · Stored securely per Advocates Act Cap 16"` — rendered in `src/components/dashboard/modules/DocumentsModule.tsx`.
- `CLIENTS_PRIVILEGED_NOTE`: `"Client contact and brief intake details. Privileged to your firm."` — rendered in `src/components/dashboard/modules/ClientsModule.tsx` (`ClientFormDialog`) and `src/pages/ClientFilePage.tsx`.
- `SIGN_IN_PRIVILEGED_FOOTER`: `"Privileged chambers workspace · Firm access only"` — rendered in `src/pages/auth/SignInPage.tsx`.
- `RECOVERY_PRIVILEGED_NOTICE`: `"To protect privileged files, clearing two-factor security triggers a waiting period and immediately notifies every active admin in your firm."` — rendered in `src/pages/auth/LostAuthenticatorPage.tsx`.

## 2. Out-of-Scope Plumbing / API Gaps

1. **Calendar hearing edit drawer (`src/api/practice.ts` & `CalendarModule.tsx`)**:
   - `CalendarModule.tsx` supports scheduling (`createHearing`), deleting (`deleteHearing`), and navigating to linked case/client files. Editing an existing hearing inline was not added because `src/api/practice.ts` does not expose `updateHearing` and `src/api/*` could not be modified in this pass.
2. **Staff role permission boundaries in API (`src/api/practice.ts` vs UI)**:
   - UI components hide destructive/write controls for `staff` on Clients and Cases (`canEdit = user?.role === 'admin' || user?.role === 'attorney'`). Matching enforcement inside `src/api/practice.ts` / backend persistence belongs to the API/auth layer.
3. **Unrouted legacy `AIModule.tsx` (`src/config.ts`)**:
   - `FEATURES.aiDrafts` remains `false` in `src/config.ts` and `/app/ai` is not routed in `src/App.tsx`; no AI controls appear anywhere in navigation or workspace views.
4. **Export archive persistence (`src/pages/admin/ExportPage.tsx`)**:
   - Export history, JSON/CSV archive generation, and the 48-hour firm deletion countdown remain wired to existing `src/api/*` hooks (`useExports`, `useScheduledAction`).
