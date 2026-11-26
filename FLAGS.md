# Claims and Regulatory Statements Inventory (`FLAGS.md`)

All verbatim statements touching certification, regulation, statutes, or legal privilege are isolated in `src/content/claims.ts` and imported into the UI without alteration so they can be reviewed independently.

| Export (`src/content/claims.ts`) | Verbatim Copy | Importing File & Line | Usage Line |
| --- | --- | --- | --- |
| `PRIVILEGED_SEAL_LABEL` | `Privileged · Firm only` | `src/components/Seal.tsx:2` | `src/components/Seal.tsx:28` |
| `DOCUMENTS_ADVOCATES_ACT_NOTICE` | `Encrypted at rest · Stored securely per Advocates Act Cap 16` | `src/components/dashboard/modules/DocumentsModule.tsx:19` | `src/components/dashboard/modules/DocumentsModule.tsx:661` |
| `CLIENTS_PRIVILEGED_NOTE` | `Client contact and brief intake details. Privileged to your firm.` | `src/components/dashboard/modules/ClientsModule.tsx:17` | `src/components/dashboard/modules/ClientsModule.tsx:175` |
| `SIGN_IN_PRIVILEGED_FOOTER` | `Privileged chambers workspace · Firm access only` | `src/pages/auth/SignInPage.tsx:14` | `src/pages/auth/SignInPage.tsx:350` |
| `RECOVERY_PRIVILEGED_NOTICE` | `To protect privileged files, clearing two-factor security triggers a waiting period and immediately notifies every active admin in your firm.` | `src/pages/auth/LostAuthenticatorPage.tsx:6` | `src/pages/auth/LostAuthenticatorPage.tsx:91` |
