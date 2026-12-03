# DigiDocLocker

DigiDocLocker is an ISM 3113 demonstration of how a citizen can manage digital records, an issuer can review or issue certificates, and a requester can verify a certificate after the citizen grants access. The site is plain HTML, CSS, and JavaScript.

## Run the demo

Open `index.html` in a browser. No account, installation, or backend is required. Use **Demo role** in the header to switch between Citizen, Issuer / reviewer, and Requester. All records and organizations are fictional.

| Demo path | How to try it |
| --- | --- |
| Sign-in and registration | On the Citizen profile, sign out. Try `DEMO-1001` and `246810` or register a new fictional ID like `DEMO-2001`. |
| Upload and verification | Select **Upload Documents → Use sample mark sheet → Upload for review**. Switch to Issuer / reviewer and find the submitted record in **Verification Center**. Compare the fields, check the confirmation, and approve. |
| Certificate issuance | Open **Certificate Applications** as Citizen or review the seeded `APP-1001` as Issuer / reviewer. Confirm prerequisites and issue it. The new record appears in the citizen’s locker. |
| Consent and requester verification | As Requester, enter `DD-1001` and a fictional purpose, or use the existing request for `DD-1003`. As Citizen, open **Document Requests** and approve it. For `DD-1003`, use the demo code `246810`. Return to Requester and select **Verify certificate**. |
| Expiration | In **My Documents**, open `DD-1004`, archive it, then filter for Archived records. |
| Reset | Use **Demo Guide → Reset fictional demo data** to restore the starting scenario. |

## Simulation and data limits

- The role selector, sign-in, identity and step-up checks, issuer records, approvals, and organization transfers simulate the expected workflow. The site has no production authentication or access-control service. Enter only fictional information.
- The demo saves record details to this browser when local storage is available. Selected file contents are available for download during that page session. The built-in sample PDF is always available. Browsers and devices do not share state.
- PDF, JPG, and PNG up to 5 MB are demo choices. Manual field entry models transcription. Automated OCR and third-party transcription services are outside this build.
- Expired records can be archived. The interview left production retention periods open, so the app uses example dates and does not impose a quantity limit or automatically purge documents.

## Source and deployment

- `index.html` defines the app shell and navigation.
- `styles.css` provides the desktop and compact layouts.
- `locker.js` contains sample records and the workflow rules.
- `app.js` connects the interface to those rules.
- `sample-mark-sheet.pdf` is the fictional source file for the sample upload.

GitHub Pages publishes from `main` and the repository root. [Open the DigiDocLocker demo](https://jeancarlosreyes.github.io/DigiDocLocker/).

## Design inputs

S. Sundaramoorthy, *UML Diagramming: A Case Study Approach* (2022), chapter 8. Paired group’s DigiDocLocker interview specification, v1.0, September 24, 2026. [Paired-group prototype](https://ethanv26.github.io/ISM3113-Group-Prototype/).
